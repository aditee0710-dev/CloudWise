/**
 * Bonus 1: On-Premise vs Cloud Cumulative Break-Even Analyzer.
 * Tracks cumulative cash outlay from Month 0 through Month 48 (4 years):
 *   On-Premise(m) = UpfrontServerCapex + m × (MonthlyPowerAndMaint + Storage + Egress)
 *   Cloud(m)      = m × MonthlyCloudTotal
 *
 * Reports the exact month when On-Premise cumulative cash cost becomes <= Cloud.
 */

const { round2 } = require("./costCalculator");

function calculateBreakEven(costResult, horizonMonths = 48) {
  const options = costResult.options;
  const onPrem = options.find((o) => o.id === "on-premise");
  const iaasOD = options.find((o) => o.id === "iaas-ondemand");
  const iaasRes = options.find((o) => o.id === "iaas-reserved");
  const paas = options.find((o) => o.id === "paas");
  const saas = options.find((o) => o.id === "saas");

  const upfrontCapex = onPrem.details.upfrontCapex;
  const onPremMonthlyOperating = round2(
    onPrem.details.monthlyPowerAndMaintenance + onPrem.storageCost + onPrem.dataTransferCost
  );

  const cloudOptions = [
    { id: "iaas-ondemand", name: "On-Demand IaaS", monthly: iaasOD.totalCost },
    { id: "iaas-reserved", name: "Reserved IaaS", monthly: iaasRes.totalCost },
    { id: "paas", name: "PaaS", monthly: paas.totalCost },
    { id: "saas", name: "SaaS", monthly: saas.totalCost },
  ];

  // Calculate exact break-even month for each cloud model
  const breakEvenPoints = cloudOptions.map((cloud) => {
    const monthlySavings = round2(cloud.monthly - onPremMonthlyOperating);
    if (monthlySavings <= 0) {
      return {
        cloudId: cloud.id,
        cloudName: cloud.name,
        cloudMonthlyCost: cloud.monthly,
        onPremMonthlyOperating,
        monthlyOperatingSavings: monthlySavings,
        breakEvenMonth: null,
        breaksEvenWithinHorizon: false,
        explanation: `${cloud.name} (₹${cloud.monthly.toLocaleString("en-IN")}/mo) stays cheaper than or equal to On-Premise ongoing costs (₹${onPremMonthlyOperating.toLocaleString("en-IN")}/mo) indefinitely.`,
      };
    }

    const exactMonths = upfrontCapex / monthlySavings;
    const breakEvenMonth = Math.ceil(exactMonths);
    return {
      cloudId: cloud.id,
      cloudName: cloud.name,
      cloudMonthlyCost: cloud.monthly,
      onPremMonthlyOperating,
      monthlyOperatingSavings: monthlySavings,
      exactMonths: round2(exactMonths),
      breakEvenMonth,
      breaksEvenWithinHorizon: breakEvenMonth <= horizonMonths,
      explanation: `On-Premise recoups its ₹${upfrontCapex.toLocaleString("en-IN")} hardware purchase and becomes cheaper than ${cloud.name} in Month ${breakEvenMonth} (~${round2(exactMonths)} months).`,
    };
  });

  // Build cumulative series from Month 0 to horizonMonths
  const series = [];
  for (let m = 0; m <= horizonMonths; m++) {
    series.push({
      month: m,
      label: `M${m}`,
      onPremise: round2(upfrontCapex + onPremMonthlyOperating * m),
      iaasOnDemand: round2(iaasOD.totalCost * m),
      iaasReserved: round2(iaasRes.totalCost * m),
      paas: round2(paas.totalCost * m),
      saas: round2(saas.totalCost * m),
    });
  }

  return {
    horizonMonths,
    upfrontCapex,
    onPremMonthlyOperating,
    serversRequired: onPrem.details.serversRequired,
    breakEvenPoints,
    series,
  };
}

module.exports = { calculateBreakEven };
