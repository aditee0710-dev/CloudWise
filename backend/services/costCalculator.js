/**
 * Mandatory Monthly Cost Calculation Engine (ABES Cloud Rate Card).
 *
 * Core formula:
 *   instances = max(1, ceil(requestsPerSecond / (instanceCapacity * 0.70)))
 *
 * Calculates all 5 mandatory options + Bonus 2 (Mixed Reserved & On-Demand plan):
 *   1. On-Demand IaaS
 *   2. Reserved IaaS (40% discount, billed for 720 hours)
 *   3. PaaS (₹6/hr, 150 req/s capacity)
 *   4. SaaS (₹150/user/month, unlimited compute)
 *   5. On-Premise ((₹2,40,000 / 36) + ₹3,000 per month per server, 400 req/s)
 */

const { SYSTEM_PARAMETERS, RATE_CARD, BILLING_ASSUMPTIONS } = require("../config/rateCard");

function round2(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Exact formula avoiding IEEE-754 rounding artifacts (e.g. 1.0000000000000002 -> 2).
 */
function calculateRequiredInstances(requestsPerSecond, capacityRps) {
  const effectiveCapacity = capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  const ratio = Number((requestsPerSecond / effectiveCapacity).toFixed(9));
  return Math.max(SYSTEM_PARAMETERS.minInstances, Math.ceil(ratio));
}

function evaluateIaasTier(traffic, tier) {
  const hourlyInstances = traffic.map((rps) =>
    calculateRequiredInstances(rps, tier.capacityRps)
  );
  const dailyInstanceHours = hourlyInstances.reduce((sum, n) => sum + n, 0);
  const monthlyInstanceHours = dailyInstanceHours * SYSTEM_PARAMETERS.daysPerMonth;
  const peakInstances = Math.max(...hourlyInstances);
  const minInstancesUsed = Math.min(...hourlyInstances);
  const avgInstances = round2(dailyInstanceHours / SYSTEM_PARAMETERS.hoursPerDay);

  const onDemandMonthlyCompute = round2(monthlyInstanceHours * tier.hourlyRate);
  const reservedHourlyRate = tier.hourlyRate * (1 - RATE_CARD.iaas.reservedDiscount);
  const reservedMonthlyCompute = round2(
    peakInstances * reservedHourlyRate * SYSTEM_PARAMETERS.billingHoursPerMonth
  );

  // Bonus 2: Optimal Mixed Reserved + On-Demand plan for this tier
  // Sweep base reserved instances R from 0 to peakInstances
  const mixedCandidates = [];
  for (let R = 0; R <= peakInstances; R++) {
    const reservedCost = round2(
      R * reservedHourlyRate * SYSTEM_PARAMETERS.billingHoursPerMonth
    );
    const onDemandTopUpHoursPerDay = hourlyInstances.reduce(
      (sum, req) => sum + Math.max(0, req - R),
      0
    );
    const onDemandTopUpCost = round2(
      onDemandTopUpHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth * tier.hourlyRate
    );
    const totalCompute = round2(reservedCost + onDemandTopUpCost);
    mixedCandidates.push({
      reservedInstances: R,
      reservedCost,
      onDemandTopUpHoursPerMonth: onDemandTopUpHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth,
      onDemandTopUpCost,
      totalCompute,
    });
  }

  mixedCandidates.sort((a, b) => a.totalCompute - b.totalCompute);
  const bestMixed = mixedCandidates[0];

  // Restore sorted order by R for charting
  const mixedCurve = [...mixedCandidates].sort(
    (a, b) => a.reservedInstances - b.reservedInstances
  );

  return {
    tierId: tier.id,
    tierName: tier.name,
    hourlyRate: tier.hourlyRate,
    reservedHourlyRate: round2(reservedHourlyRate),
    capacityRps: tier.capacityRps,
    effectiveCapacityRps: round2(tier.capacityRps * SYSTEM_PARAMETERS.targetUtilisation),
    hourlyInstances,
    dailyInstanceHours,
    monthlyInstanceHours,
    peakInstances,
    minInstancesUsed,
    avgInstances,
    onDemandMonthlyCompute,
    reservedMonthlyCompute,
    bestMixed,
    mixedCurve,
  };
}

function calculateMonthlyCosts(input) {
  const { traffic, users, storageGB, dataOutGB, iaasTier = "auto" } = input;
  const peakRps = Math.max(...traffic);
  const minRps = Math.min(...traffic);
  const avgRps = round2(traffic.reduce((sum, r) => sum + r, 0) / 24);

  // Common add-ons from centralized ABES rate card
  const storageCost = round2(storageGB * RATE_CARD.storage.monthlyPerGB);
  const dataTransferCost = round2(dataOutGB * RATE_CARD.dataTransferOut.perGB);

  // Evaluate all 3 IaaS VM sizes
  const iaasTierResults = {
    small: evaluateIaasTier(traffic, RATE_CARD.iaas.tiers.small),
    medium: evaluateIaasTier(traffic, RATE_CARD.iaas.tiers.medium),
    large: evaluateIaasTier(traffic, RATE_CARD.iaas.tiers.large),
  };

  // Pick selected tier: user-chosen or cheapest on-demand IaaS tier
  let selectedIaasKey = iaasTier;
  if (selectedIaasKey === "auto" || !iaasTierResults[selectedIaasKey]) {
    selectedIaasKey = Object.values(iaasTierResults).sort(
      (a, b) => a.onDemandMonthlyCompute - b.onDemandMonthlyCompute
    )[0].tierId;
  }
  const selectedIaas = iaasTierResults[selectedIaasKey];

  // 1. On-Demand IaaS
  const iaasOnDemandTotal = round2(
    selectedIaas.onDemandMonthlyCompute + storageCost + dataTransferCost
  );

  // 2. Reserved IaaS (40% discount, 720 hours, sized to peak hourly instances)
  const iaasReservedTotal = round2(
    selectedIaas.reservedMonthlyCompute + storageCost + dataTransferCost
  );

  // 3. PaaS (₹6/hour, 150 req/s capacity)
  const paasHourlyInstances = traffic.map((rps) =>
    calculateRequiredInstances(rps, RATE_CARD.paas.capacityRps)
  );
  const paasDailyInstanceHours = paasHourlyInstances.reduce((sum, n) => sum + n, 0);
  const paasMonthlyInstanceHours = paasDailyInstanceHours * SYSTEM_PARAMETERS.daysPerMonth;
  const paasPeakInstances = Math.max(...paasHourlyInstances);
  const paasMonthlyCompute = round2(paasMonthlyInstanceHours * RATE_CARD.paas.hourlyRate);
  const paasTotal = round2(paasMonthlyCompute + storageCost + dataTransferCost);

  // 4. SaaS (₹150 per user per month, unlimited compute; storage/transfer bundled)
  const saasCompute = round2(users * RATE_CARD.saas.monthlyPerUser);
  const saasTotal = saasCompute;

  // 5. On-Premise ((₹2,40,000 / 36) + ₹3,000 per month per server)
  const onPremServers = calculateRequiredInstances(peakRps, RATE_CARD.onPremise.capacityRps);
  const onPremMonthlyAmortizedCapex = round2(
    onPremServers * (RATE_CARD.onPremise.serverCost / RATE_CARD.onPremise.amortizationMonths)
  );
  const onPremMonthlyPower = round2(
    onPremServers * RATE_CARD.onPremise.monthlyPowerAndMaintenance
  );
  const onPremMonthlyCompute = round2(onPremMonthlyAmortizedCapex + onPremMonthlyPower);
  const onPremTotal = round2(onPremMonthlyCompute + storageCost + dataTransferCost);

  const rawOptions = [
    {
      id: "iaas-ondemand",
      name: "On-Demand IaaS",
      shortName: "IaaS (OD)",
      computeCost: selectedIaas.onDemandMonthlyCompute,
      storageCost,
      dataTransferCost,
      totalCost: iaasOnDemandTotal,
      addonsIncludedInBase: false,
      formula: `${selectedIaas.monthlyInstanceHours} inst-hrs × ₹${selectedIaas.hourlyRate}/hr (${selectedIaas.tierName})`,
      assumption: `Uses ${selectedIaas.tierName} (${selectedIaas.capacityRps} req/s nominal, ${selectedIaas.effectiveCapacityRps} req/s @ 70%). Scales hourly with min 1 instance, repeated for 30 days.`,
      details: {
        tierName: selectedIaas.tierName,
        tierId: selectedIaas.tierId,
        hourlyRate: selectedIaas.hourlyRate,
        capacityRps: selectedIaas.capacityRps,
        effectiveCapacityRps: selectedIaas.effectiveCapacityRps,
        peakInstances: selectedIaas.peakInstances,
        avgInstances: selectedIaas.avgInstances,
        monthlyInstanceHours: selectedIaas.monthlyInstanceHours,
        hourlyInstances: selectedIaas.hourlyInstances,
      },
    },
    {
      id: "iaas-reserved",
      name: "Reserved IaaS",
      shortName: "IaaS (Res)",
      computeCost: selectedIaas.reservedMonthlyCompute,
      storageCost,
      dataTransferCost,
      totalCost: iaasReservedTotal,
      addonsIncludedInBase: false,
      formula: `${selectedIaas.peakInstances} peak inst × ₹${selectedIaas.reservedHourlyRate}/hr (40% off) × 720 hrs`,
      assumption: `Peak-sized reservation (${selectedIaas.peakInstances} × ${selectedIaas.tierName}) committed for all 720 hours/month at a 40% discount to guarantee zero capacity shortages.`,
      details: {
        tierName: selectedIaas.tierName,
        tierId: selectedIaas.tierId,
        fullHourlyRate: selectedIaas.hourlyRate,
        reservedHourlyRate: selectedIaas.reservedHourlyRate,
        discountPct: RATE_CARD.iaas.reservedDiscount * 100,
        reservedInstances: selectedIaas.peakInstances,
        billedHours: SYSTEM_PARAMETERS.billingHoursPerMonth,
      },
    },
    {
      id: "paas",
      name: "PaaS",
      shortName: "PaaS",
      computeCost: paasMonthlyCompute,
      storageCost,
      dataTransferCost,
      totalCost: paasTotal,
      addonsIncludedInBase: false,
      formula: `${paasMonthlyInstanceHours} inst-hrs × ₹${RATE_CARD.paas.hourlyRate}/hr (App Instance)`,
      assumption: `Managed App Instances (150 req/s nominal, 105 req/s @ 70%) scaling 1 instance at a time with min 1 instance, repeated for 30 days.`,
      details: {
        hourlyRate: RATE_CARD.paas.hourlyRate,
        capacityRps: RATE_CARD.paas.capacityRps,
        effectiveCapacityRps: round2(
          RATE_CARD.paas.capacityRps * SYSTEM_PARAMETERS.targetUtilisation
        ),
        peakInstances: paasPeakInstances,
        avgInstances: round2(paasDailyInstanceHours / 24),
        monthlyInstanceHours: paasMonthlyInstanceHours,
        hourlyInstances: paasHourlyInstances,
      },
    },
    {
      id: "saas",
      name: "SaaS",
      shortName: "SaaS",
      computeCost: saasCompute,
      storageCost: 0,
      dataTransferCost: 0,
      standaloneAddonsIfSeparate: round2(storageCost + dataTransferCost),
      totalCost: saasTotal,
      addonsIncludedInBase: true,
      formula: `${users} users × ₹${RATE_CARD.saas.monthlyPerUser}/user/month`,
      assumption:
        "Unlimited compute capacity. Storage and data transfer are modeled as bundled into the per-user SaaS fee (standalone ABES storage/egress values shown separately for transparency).",
      details: {
        users,
        monthlyPerUser: RATE_CARD.saas.monthlyPerUser,
        unlimitedCompute: true,
      },
    },
    {
      id: "on-premise",
      name: "On-Premise",
      shortName: "On-Prem",
      computeCost: onPremMonthlyCompute,
      storageCost,
      dataTransferCost,
      totalCost: onPremTotal,
      addonsIncludedInBase: false,
      formula: `${onPremServers} server${onPremServers > 1 ? "s" : ""} × ((₹2,40,000 / 36) + ₹3,000)`,
      assumption: `Hardware capex (₹${(onPremServers * RATE_CARD.onPremise.serverCost).toLocaleString("en-IN")}) amortized over 36 months + ₹3,000/mo power & maintenance per server. Each server handles 400 req/s (280 req/s @ 70%).`,
      details: {
        serversRequired: onPremServers,
        upfrontCapex: onPremServers * RATE_CARD.onPremise.serverCost,
        monthlyAmortizedCapex: onPremMonthlyAmortizedCapex,
        monthlyPowerAndMaintenance: onPremMonthlyPower,
        amortizationMonths: RATE_CARD.onPremise.amortizationMonths,
        capacityPerServerRps: RATE_CARD.onPremise.capacityRps,
        effectiveCapacityPerServerRps: round2(
          RATE_CARD.onPremise.capacityRps * SYSTEM_PARAMETERS.targetUtilisation
        ),
      },
    },
  ];

  // Determine cheapest option and cost differences
  const sorted = [...rawOptions].sort((a, b) => a.totalCost - b.totalCost);
  const cheapest = sorted[0];
  const mostExpensive = sorted[sorted.length - 1];

  const options = rawOptions.map((opt) => ({
    ...opt,
    isCheapest: opt.id === cheapest.id,
    differenceFromCheapest: round2(opt.totalCost - cheapest.totalCost),
    differencePct:
      cheapest.totalCost > 0
        ? round2(((opt.totalCost - cheapest.totalCost) / cheapest.totalCost) * 100)
        : 0,
    rank: sorted.findIndex((s) => s.id === opt.id) + 1,
  }));

  // Generate plain-English "Why is the cheapest option winning?" insights
  const secondCheapest = sorted[1];
  const savingsVsSecond = round2(secondCheapest.totalCost - cheapest.totalCost);
  const insights = [];

  insights.push(
    `${cheapest.name} is the cheapest overall option at ₹${cheapest.totalCost.toLocaleString("en-IN")}/month, saving ₹${savingsVsSecond.toLocaleString("en-IN")}/month compared to ${secondCheapest.name} (₹${secondCheapest.totalCost.toLocaleString("en-IN")}/month).`
  );

  // Peak-to-average ratio insight
  const peakToAvgRatio = avgRps > 0 ? round2(peakRps / avgRps) : 1;
  if (peakToAvgRatio >= 2.2) {
    insights.push(
      `Your traffic is spiky (peak ${peakRps} req/s vs average ${avgRps} req/s, ratio ${peakToAvgRatio}×). On-demand elasticity avoids paying 24/7 for idle peak capacity.`
    );
  } else {
    insights.push(
      `Your traffic is relatively steady (peak ${peakRps} req/s vs average ${avgRps} req/s, ratio ${peakToAvgRatio}×). Reserved capacity or amortized On-Premise becomes very competitive.`
    );
  }

  // IaaS vs PaaS nuance
  const iaasOD = options.find((o) => o.id === "iaas-ondemand");
  const paasOpt = options.find((o) => o.id === "paas");
  if (iaasOD.computeCost === paasOpt.computeCost) {
    insights.push(
      `On-Demand IaaS and PaaS tie at ₹${iaasOD.computeCost.toLocaleString("en-IN")}/mo compute because both cost ₹0.04 per nominal req/s/hour and match rounding on this curve.`
    );
  } else if (iaasOD.computeCost < paasOpt.computeCost) {
    insights.push(
      `On-Demand IaaS (${selectedIaas.tierName}) beats PaaS compute by ₹${round2(paasOpt.computeCost - iaasOD.computeCost).toLocaleString("en-IN")}/mo because finer instance granularity reduces hourly rounding waste.`
    );
  } else {
    insights.push(
      `PaaS beats On-Demand IaaS (${selectedIaas.tierName}) compute by ₹${round2(iaasOD.computeCost - paasOpt.computeCost).toLocaleString("en-IN")}/mo because 105 req/s effective steps fit your traffic curve more tightly.`
    );
  }

  // SaaS break-even user note
  const saasBreakEvenUsers =
    cheapest.id !== "saas" ? Math.floor(cheapest.totalCost / RATE_CARD.saas.monthlyPerUser) : users;
  if (cheapest.id === "saas") {
    insights.push(
      `With ${users} users, SaaS (₹${saasCompute.toLocaleString("en-IN")}/mo) undercuts self-managed compute plus storage (₹${storageCost.toLocaleString("en-IN")}) and egress (₹${dataTransferCost.toLocaleString("en-IN")}).`
    );
  } else {
    insights.push(
      `At ₹150/user/month, SaaS is only cheaper below roughly ${saasBreakEvenUsers} users for this workload's traffic and data profile.`
    );
  }

  // Bonus 2: Best Mixed Reserved + On-Demand plan across ALL IaaS tiers
  const allMixedWinners = Object.values(iaasTierResults).map((tierRes) => ({
    tierId: tierRes.tierId,
    tierName: tierRes.tierName,
    hourlyRate: tierRes.hourlyRate,
    reservedHourlyRate: tierRes.reservedHourlyRate,
    capacityRps: tierRes.capacityRps,
    peakInstances: tierRes.peakInstances,
    ...tierRes.bestMixed,
    totalWithAddons: round2(tierRes.bestMixed.totalCompute + storageCost + dataTransferCost),
    savingsVsPureOnDemand: round2(
      tierRes.onDemandMonthlyCompute - tierRes.bestMixed.totalCompute
    ),
    savingsVsPureReserved: round2(
      tierRes.reservedMonthlyCompute - tierRes.bestMixed.totalCompute
    ),
    curve: tierRes.mixedCurve,
  }));

  const selectedMixed =
    allMixedWinners.find((m) => m.tierId === selectedIaas.tierId) || allMixedWinners[0];
  const bestOverallMixed = [...allMixedWinners].sort(
    (a, b) => a.totalCompute - b.totalCompute
  )[0];

  return {
    summary: {
      peakRps,
      minRps,
      avgRps,
      peakToAvgRatio,
      storageGB,
      dataOutGB,
      storageCost,
      dataTransferCost,
      cheapestOptionId: cheapest.id,
      cheapestOptionName: cheapest.name,
      cheapestTotalCost: cheapest.totalCost,
      mostExpensiveOptionName: mostExpensive.name,
      mostExpensiveTotalCost: mostExpensive.totalCost,
      maxMonthlySavings: round2(mostExpensive.totalCost - cheapest.totalCost),
      selectedIaasTier: selectedIaas.tierId,
      selectedIaasTierName: selectedIaas.tierName,
    },
    options,
    iaasTierBreakdown: Object.values(iaasTierResults).map((t) => ({
      tierId: t.tierId,
      tierName: t.tierName,
      hourlyRate: t.hourlyRate,
      capacityRps: t.capacityRps,
      effectiveCapacityRps: t.effectiveCapacityRps,
      peakInstances: t.peakInstances,
      monthlyInstanceHours: t.monthlyInstanceHours,
      onDemandMonthlyCompute: t.onDemandMonthlyCompute,
      reservedMonthlyCompute: t.reservedMonthlyCompute,
      mixedBestCompute: t.bestMixed.totalCompute,
      mixedBestReservedCount: t.bestMixed.reservedInstances,
    })),
    mixedPlan: {
      selectedTier: selectedMixed,
      bestOverall: bestOverallMixed,
      allTiers: allMixedWinners.map(({ curve, ...rest }) => rest),
    },
    insights,
    assumptions: BILLING_ASSUMPTIONS,
  };
}

module.exports = {
  calculateRequiredInstances,
  calculateMonthlyCosts,
  round2,
};
