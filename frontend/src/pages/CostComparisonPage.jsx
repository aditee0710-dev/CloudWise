import React, { useState } from "react";
import { Award, Lightbulb, Sparkles, TrendingUp, Info } from "lucide-react";
import { useWorkload } from "../hooks/useWorkload";
import { Badge, LoadingSpinner, SectionHeader } from "../components/common/UiPrimitives";
import { CostBreakdownChart } from "../components/charts/CostBarChart";
import { BreakEvenChart } from "../components/charts/BreakEvenChart";
import { MixedPlanSweepChart } from "../components/charts/WorkloadCharts";
import { formatINR } from "../services/format";

export function CostComparisonPage() {
  const { estimate, loading } = useWorkload();
  const [stackedView, setStackedView] = useState(true);

  if (!estimate && loading) return <LoadingSpinner />;
  if (!estimate) return null;

  const { costBreakdown, breakEvenAnalysis } = estimate;
  const { options, summary, insights, assumptions, mixedPlan, iaasTierBreakdown } = costBreakdown;
  const mixedWinner = mixedPlan?.selectedTier;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 3 • Financial Analysis"
        title="Monthly Cost Comparison"
        description="Side-by-side comparison of all five deployment & billing models using the fictional ABES Cloud rate card (30 days = 720 hours, 70% target utilisation)."
        actions={
          <div className="inline-flex rounded-xl border border-ivory-300 bg-white p-1">
            <button
              onClick={() => setStackedView(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                stackedView ? "bg-navy-900 text-ivory-50" : "text-navy-700 hover:bg-ivory-200"
              }`}
            >
              Stacked Components
            </button>
            <button
              onClick={() => setStackedView(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                !stackedView ? "bg-navy-900 text-ivory-50" : "text-navy-700 hover:bg-ivory-200"
              }`}
            >
              Total Monthly
            </button>
          </div>
        }
      />

      {/* 5 Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {options.map((opt) => (
          <div
            key={opt.id}
            className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
              opt.isCheapest
                ? "bg-navy-900 text-ivory-50 border-navy-800 shadow-cardHover ring-2 ring-tealaccent-500/40"
                : "bg-white text-navy-900 border-ivory-300 shadow-card"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    opt.isCheapest ? "text-tealaccent-400" : "text-navy-700/70"
                  }`}
                >
                  Rank #{opt.rank}
                </span>
                {opt.isCheapest && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tealaccent-600 text-white px-2 py-0.5 text-[10px] font-bold">
                    <Award className="w-3 h-3" /> Cheapest
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold leading-tight">{opt.name}</h3>
              <p className="text-2xl font-extrabold mt-2 tabular-nums">
                {formatINR(opt.totalCost)}
                <span
                  className={`text-xs font-medium ml-1 ${
                    opt.isCheapest ? "text-navy-200" : "text-navy-700/65"
                  }`}
                >
                  /mo
                </span>
              </p>
              <p
                className={`text-[11px] mt-1 font-semibold ${
                  opt.isCheapest ? "text-tealaccent-300" : "text-amber-700"
                }`}
              >
                {opt.isCheapest
                  ? "Lowest total cost"
                  : `+${formatINR(opt.differenceFromCheapest)} (+${opt.differencePct}%)`}
              </p>
            </div>

            <div
              className={`pt-3 border-t text-[11px] space-y-1 ${
                opt.isCheapest ? "border-navy-700/70 text-navy-100/85" : "border-ivory-200 text-navy-700/85"
              }`}
            >
              <div className="flex justify-between">
                <span>Compute</span>
                <span className="font-semibold tabular-nums">{formatINR(opt.computeCost)}</span>
              </div>
              <div className="flex justify-between">
                <span>Storage</span>
                <span className="font-semibold tabular-nums">
                  {opt.addonsIncludedInBase ? "Included" : formatINR(opt.storageCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Data Out</span>
                <span className="font-semibold tabular-nums">
                  {opt.addonsIncludedInBase ? "Included" : formatINR(opt.dataTransferCost)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Chart + Insights */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 cw-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-1">
            Visual Cost Comparison (INR / month)
          </h2>
          <p className="text-xs text-navy-700/70 mb-4">
            Hover over any bar to inspect compute, storage, and outbound transfer separately.
          </p>
          <CostBreakdownChart options={options} height={315} stacked={stackedView} />
        </div>

        <div className="lg:col-span-5 cw-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-tealaccent-50 border border-tealaccent-200 text-tealaccent-700 flex items-center justify-center">
              <Lightbulb className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-navy-900">Why One Option Is Cheaper</h2>
          </div>

          <ul className="space-y-3">
            {insights.map((text, i) => (
              <li
                key={i}
                className="rounded-xl border border-ivory-200 bg-ivory-50/80 p-3 text-xs text-navy-800 leading-relaxed"
              >
                {text}
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-ivory-100 border border-ivory-300 p-3 text-[11px] text-navy-700">
            <strong>IaaS VM Tiers Tested:</strong>{" "}
            {iaasTierBreakdown.map((t) => (
              <span key={t.tierId} className="inline-block mr-3 mt-1">
                <strong>{t.tierName}:</strong> OD {formatINR(t.onDemandMonthlyCompute)} / Res{" "}
                {formatINR(t.reservedMonthlyCompute)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Formula & Assumptions Table */}
      <div className="cw-card overflow-hidden">
        <div className="px-6 py-4 border-b border-ivory-200">
          <h2 className="text-base font-bold text-navy-900">Formula & Billing Breakdown</h2>
          <p className="text-xs text-navy-700/70">
            Exact calculation formula and capacity assumption used for every option.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory-100 text-[11px] uppercase tracking-wider text-navy-700">
              <tr>
                <th className="px-5 py-3">Option</th>
                <th className="px-4 py-3 text-right">Compute</th>
                <th className="px-4 py-3 text-right">Storage</th>
                <th className="px-4 py-3 text-right">Transfer</th>
                <th className="px-4 py-3 text-right">Total / mo</th>
                <th className="px-5 py-3">Formula & Assumption</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {options.map((opt) => (
                <tr key={opt.id} className={opt.isCheapest ? "bg-tealaccent-50/40" : "bg-white"}>
                  <td className="px-5 py-3.5 font-bold text-navy-900 whitespace-nowrap">
                    {opt.name}
                    {opt.isCheapest && (
                      <Badge variant="softTeal" className="ml-2 text-[10px]">
                        Best
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{formatINR(opt.computeCost)}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {opt.addonsIncludedInBase ? (
                      <span className="text-xs text-navy-700/65">Bundled</span>
                    ) : (
                      formatINR(opt.storageCost)
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {opt.addonsIncludedInBase ? (
                      <span className="text-xs text-navy-700/65">Bundled</span>
                    ) : (
                      formatINR(opt.dataTransferCost)
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right font-extrabold text-navy-900 tabular-nums">
                    {formatINR(opt.totalCost)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-navy-700/85 max-w-md">
                    <p className="font-mono text-[11px] font-semibold text-navy-900 mb-0.5">
                      {opt.formula}
                    </p>
                    <p>{opt.assumption}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* BONUS 2: Mixed Reserved + On-Demand Plan */}
      {mixedWinner && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 cw-card p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-tealaccent-700 mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Bonus 2 • Optimization
                  </span>
                </div>
                <h2 className="text-base font-bold text-navy-900">
                  Mixed Reserved + On-Demand IaaS Plan ({mixedWinner.tierName})
                </h2>
                <p className="text-xs text-navy-700/75 mt-0.5">
                  Testing every reserved base count from 0 to {mixedWinner.peakInstances} peak
                  instances to find the cheapest valid compute combination.
                </p>
              </div>
              <Badge variant="teal">{mixedWinner.reservedInstances} Reserved Best</Badge>
            </div>
            <MixedPlanSweepChart curve={mixedWinner.curve} height={250} />
          </div>

          <div className="lg:col-span-5 cw-card p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-navy-900">Optimal Mixed Breakdown</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-ivory-200">
                  <span className="text-navy-700">Reserved Base Instances</span>
                  <span className="font-bold text-navy-900">{mixedWinner.reservedInstances} × {mixedWinner.tierName}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-ivory-200">
                  <span className="text-navy-700">Reserved Compute (40% off)</span>
                  <span className="font-bold tabular-nums">{formatINR(mixedWinner.reservedCost)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-ivory-200">
                  <span className="text-navy-700">On-Demand Peak Top-Up</span>
                  <span className="font-bold tabular-nums">{formatINR(mixedWinner.onDemandTopUpCost)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-ivory-200">
                  <span className="text-navy-700">Storage + Transfer</span>
                  <span className="font-bold tabular-nums">
                    {formatINR(summary.storageCost + summary.dataTransferCost)}
                  </span>
                </div>
                <div className="flex justify-between py-2 text-base font-extrabold text-tealaccent-700">
                  <span>Optimal Mixed Total / mo</span>
                  <span className="tabular-nums">{formatINR(mixedWinner.totalWithAddons)}</span>
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-tealaccent-50 border border-tealaccent-200 p-3 text-xs text-tealaccent-900">
              Saves <strong>{formatINR(mixedWinner.savingsVsPureOnDemand)}/mo</strong> vs pure
              On-Demand and <strong>{formatINR(mixedWinner.savingsVsPureReserved)}/mo</strong> vs
              pure peak-sized Reserved IaaS.
            </div>
          </div>
        </div>
      )}

      {/* BONUS 1: Break-Even Analysis */}
      <div className="cw-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-tealaccent-700 mb-1">
              <TrendingUp className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Bonus 1 • Long-Term CapEx vs OpEx
              </span>
            </div>
            <h2 className="text-base font-bold text-navy-900">
              On-Premise vs Cloud Break-Even Analysis (48 Months)
            </h2>
            <p className="text-xs text-navy-700/75 mt-0.5">
              Compares cumulative cash outlay starting from{" "}
              <strong>{formatINR(breakEvenAnalysis.upfrontCapex)}</strong> upfront hardware
              purchase ({breakEvenAnalysis.serversRequired} server
              {breakEvenAnalysis.serversRequired > 1 ? "s" : ""}) +{" "}
              <strong>{formatINR(breakEvenAnalysis.onPremMonthlyOperating)}/mo</strong> ongoing
              power, storage & egress.
            </p>
          </div>
        </div>

        <BreakEvenChart breakEvenAnalysis={breakEvenAnalysis} height={310} />

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {breakEvenAnalysis.breakEvenPoints.map((pt) => (
            <div key={pt.cloudId} className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-3.5">
              <p className="text-xs font-bold text-navy-900">{pt.cloudName}</p>
              <p className="text-lg font-extrabold text-tealaccent-700 mt-1">
                {pt.breakEvenMonth ? `Month ${pt.breakEvenMonth}` : "Cloud Always Cheaper"}
              </p>
              <p className="text-[11px] text-navy-700/75 mt-1 leading-snug">{pt.explanation}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Transparent Billing Assumptions */}
      <div className="cw-card p-5 bg-ivory-50/90 space-y-2.5">
        <div className="flex items-center gap-2 text-navy-900">
          <Info className="w-4 h-4 text-tealaccent-600" />
          <h3 className="text-sm font-bold">Documented Billing Assumptions</h3>
        </div>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-navy-700/85 list-disc pl-5">
          {assumptions.map((a, i) => (
            <li key={i} className="leading-relaxed">
              {a}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
