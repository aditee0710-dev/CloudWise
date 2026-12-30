/**
 * 24-Hour Elasticity Simulator with mandatory 1-hour scale-up delay.
 *
 * Rules:
 * - Target utilisation: 70% (effectiveCapacity = capacityRps * 0.70)
 * - Minimum instances: 1 at every hour
 * - Scale-up delay: 1 hour (a newly requested instance serves traffic only from the next hour)
 * - Billing month: 30 days = 720 hours
 */

const { SYSTEM_PARAMETERS, RATE_CARD } = require("../config/rateCard");
const { calculateRequiredInstances, round2 } = require("./costCalculator");

function resolveSimSpec(simulationTarget, recommendedServiceModel, selectedIaasTierId) {
  if (simulationTarget === "paas") {
    return {
      targetId: "paas",
      label: "PaaS App Instance",
      hourlyRate: RATE_CARD.paas.hourlyRate,
      capacityRps: RATE_CARD.paas.capacityRps,
    };
  }
  if (simulationTarget && RATE_CARD.iaas.tiers[simulationTarget]) {
    const t = RATE_CARD.iaas.tiers[simulationTarget];
    return {
      targetId: t.id,
      label: `IaaS ${t.name}`,
      hourlyRate: t.hourlyRate,
      capacityRps: t.capacityRps,
    };
  }
  // Auto mode follows the recommended service model (PaaS if PaaS/SaaS, else selected IaaS tier)
  if (recommendedServiceModel === "PaaS") {
    return {
      targetId: "paas",
      label: "PaaS App Instance",
      hourlyRate: RATE_CARD.paas.hourlyRate,
      capacityRps: RATE_CARD.paas.capacityRps,
    };
  }
  const fallbackTier = RATE_CARD.iaas.tiers[selectedIaasTierId] || RATE_CARD.iaas.tiers.small;
  return {
    targetId: fallbackTier.id,
    label: `IaaS ${fallbackTier.name}`,
    hourlyRate: fallbackTier.hourlyRate,
    capacityRps: fallbackTier.capacityRps,
  };
}

function runElasticitySimulation(input, costResult, recommendationResult) {
  const { traffic, simulationTarget = "auto", cyclicDelay = false } = input;
  const spec = resolveSimSpec(
    simulationTarget,
    recommendationResult?.serviceModel?.recommended,
    costResult?.summary?.selectedIaasTier
  );

  const effectiveCapacityPerInstance = round2(
    spec.capacityRps * SYSTEM_PARAMETERS.targetUtilisation
  );

  // Step 1: Compute required instances at each hour (0..23)
  const required = traffic.map((rps) => calculateRequiredInstances(rps, spec.capacityRps));
  const peakInstances = Math.max(...required);
  const peakRps = Math.max(...traffic);

  // Step 2: Apply 1-hour scale-up delay
  // Initial hour 0 starts at 1 instance (cold start) OR hour 23's requirement (cyclic steady state).
  const initialAvailable = cyclicDelay ? required[23] : SYSTEM_PARAMETERS.minInstances;
  const hourly = [];

  for (let h = 0; h < 24; h++) {
    const rps = traffic[h];
    const req = required[h];
    const prevReq = h === 0 ? initialAvailable : required[h - 1];

    // Scale-up delay: cannot jump higher than what was already running/requested in hour h-1.
    // Scale-down happens immediately when demand drops below previous capacity (prevents stale bloat).
    const available = Math.max(
      SYSTEM_PARAMETERS.minInstances,
      req > prevReq ? prevReq : req
    );

    const requestedForNextHour = req > available ? req - available : 0;
    const effectiveCapacity = round2(available * effectiveCapacityPerInstance);
    const nominalCapacity = round2(available * spec.capacityRps);
    const isSlaBreach = rps > effectiveCapacity + 1e-9; // Equivalent to available < required
    const unservedRps = isSlaBreach ? round2(rps - effectiveCapacity) : 0;
    const utilizationPct =
      nominalCapacity > 0 ? round2((rps / nominalCapacity) * 100) : 0;

    // Raw fractional instances actually needed to keep utilisation at 70%
    const idealFractionalInstances = rps / effectiveCapacityPerInstance;
    const overProvisionedAutoInstances = Math.max(0, available - idealFractionalInstances);
    const overProvisionedFixedInstances = Math.max(0, peakInstances - idealFractionalInstances);

    const autoScaleHourlyCost = round2(available * spec.hourlyRate);
    const fixedPeakHourlyCost = round2(peakInstances * spec.hourlyRate);

    hourly.push({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      trafficRps: rps,
      requiredInstances: req,
      availableInstances: available,
      fixedPeakInstances: peakInstances,
      requestedForNextHour,
      effectiveCapacityRps: effectiveCapacity,
      nominalCapacityRps: nominalCapacity,
      utilizationPct,
      isSlaBreach,
      unservedRps,
      autoScaleHourlyCost,
      fixedPeakHourlyCost,
      autoScaleMonthlyAtHour: round2(autoScaleHourlyCost * SYSTEM_PARAMETERS.daysPerMonth),
      fixedPeakMonthlyAtHour: round2(fixedPeakHourlyCost * SYSTEM_PARAMETERS.daysPerMonth),
      overProvisionedAutoInstances: round2(overProvisionedAutoInstances),
      overProvisionedFixedInstances: round2(overProvisionedFixedInstances),
      status: isSlaBreach
        ? "SLA Breach"
        : requestedForNextHour > 0
        ? "Scaling Up"
        : available < prevReq
        ? "Scaled Down"
        : "Healthy",
    });
  }

  // Step 3: Aggregate metrics
  const totalAutoInstanceHoursDay = hourly.reduce((s, r) => s + r.availableInstances, 0);
  const totalRequiredInstanceHoursDay = hourly.reduce((s, r) => s + r.requiredInstances, 0);
  const totalFixedInstanceHoursDay = peakInstances * 24;

  const autoScaleDailyCost = round2(totalAutoInstanceHoursDay * spec.hourlyRate);
  const autoScaleMonthlyCost = round2(autoScaleDailyCost * SYSTEM_PARAMETERS.daysPerMonth);

  const idealNoDelayMonthlyCost = round2(
    totalRequiredInstanceHoursDay * spec.hourlyRate * SYSTEM_PARAMETERS.daysPerMonth
  );

  const fixedPeakDailyCost = round2(totalFixedInstanceHoursDay * spec.hourlyRate);
  const fixedPeakMonthlyCost = round2(fixedPeakDailyCost * SYSTEM_PARAMETERS.daysPerMonth);

  const savingsMonthly = round2(fixedPeakMonthlyCost - autoScaleMonthlyCost);
  const savingsPct =
    fixedPeakMonthlyCost > 0 ? round2((savingsMonthly / fixedPeakMonthlyCost) * 100) : 0;

  // Idle over-provisioning waste % relative to exact 70%-utilisation fractional demand
  const totalAutoOverProv = hourly.reduce((s, r) => s + r.overProvisionedAutoInstances, 0);
  const totalFixedOverProv = hourly.reduce((s, r) => s + r.overProvisionedFixedInstances, 0);

  const fixedWastePct =
    totalFixedInstanceHoursDay > 0
      ? round2((totalFixedOverProv / totalFixedInstanceHoursDay) * 100)
      : 0;
  const autoScaleWastePct =
    totalAutoInstanceHoursDay > 0
      ? round2((totalAutoOverProv / totalAutoInstanceHoursDay) * 100)
      : 0;

  const breachHours = hourly.filter((r) => r.isSlaBreach);
  const totalUnservedRpsHours = round2(
    breachHours.reduce((s, r) => s + r.unservedRps, 0)
  );

  return {
    config: {
      ...spec,
      effectiveCapacityPerInstance,
      targetUtilisationPct: SYSTEM_PARAMETERS.targetUtilisation * 100,
      minInstances: SYSTEM_PARAMETERS.minInstances,
      scaleUpDelayHours: SYSTEM_PARAMETERS.scaleUpDelayHours,
      cyclicDelay,
      initialAvailableInstances: initialAvailable,
    },
    summary: {
      peakRps,
      peakInstances,
      totalAutoInstanceHoursDay,
      totalAutoInstanceHoursMonth: totalAutoInstanceHoursDay * SYSTEM_PARAMETERS.daysPerMonth,
      totalFixedInstanceHoursDay,
      totalFixedInstanceHoursMonth: totalFixedInstanceHoursDay * SYSTEM_PARAMETERS.daysPerMonth,
      totalRequiredInstanceHoursMonth:
        totalRequiredInstanceHoursDay * SYSTEM_PARAMETERS.daysPerMonth,
      autoScaleDailyCost,
      autoScaleMonthlyCost,
      idealNoDelayMonthlyCost,
      fixedPeakDailyCost,
      fixedPeakMonthlyCost,
      savingsMonthly,
      savingsPct,
      fixedWastePct,
      autoScaleWastePct,
      wasteReductionPct: round2(fixedWastePct - autoScaleWastePct),
      slaBreachCount: breachHours.length,
      slaBreachLabels: breachHours.map((b) => b.label),
      totalUnservedRpsHours,
      averageUtilizationPct: round2(
        hourly.reduce((s, r) => s + r.utilizationPct, 0) / 24
      ),
    },
    hourly,
    delayExplanation:
      "When traffic jumps above the effective capacity (70% × nominal capacity) of currently running instances, the autoscaler detects the breach and requests new instances immediately. Because of the mandatory 1-hour scale-up delay (booting VM/container, pulling image, passing health checks), those new instances only begin serving traffic in the next hour — causing temporary SLA breach windows on sudden spikes.",
  };
}

module.exports = { runElasticitySimulation };
