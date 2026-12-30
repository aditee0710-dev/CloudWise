import React from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Wallet,
  TrendingDown,
  AlertTriangle,
  ArrowRight,
  SlidersHorizontal,
  Layers,
  Server,
  Clock,
  Sparkles,
} from "lucide-react";
import { useWorkload } from "../hooks/useWorkload";
import { StatCard } from "../components/common/StatCard";
import { Badge, LoadingSpinner, SectionHeader } from "../components/common/UiPrimitives";
import { CostBreakdownChart } from "../components/charts/CostBarChart";
import { HourlyTrafficChart } from "../components/charts/ElasticityCharts";
import { BreakEvenChart } from "../components/charts/BreakEvenChart";
import { formatINR } from "../services/format";

export function DashboardPage() {
  const { workload, estimate, loading, applyTemplate, config } = useWorkload();

  if (!estimate && loading) {
    return <LoadingSpinner />;
  }

  if (!estimate) {
    return (
      <div className="cw-card p-8 text-center space-y-3">
        <h2 className="text-lg font-bold text-navy-900">Ready to analyze your cloud workload</h2>
        <p className="text-sm text-navy-700/75">
          Configure your startup traffic curve or ensure the backend API is running on port 5000.
        </p>
        <Link to="/configure" className="cw-btn-accent">
          Configure Workload
        </Link>
      </div>
    );
  }

  const { recommendations, costBreakdown, elasticityResults, breakEvenAnalysis } = estimate;
  const sum = costBreakdown.summary;
  const sim = elasticityResults.summary;
  const cheapest = costBreakdown.options.find((o) => o.isCheapest);
  const templates = Object.values(config?.trafficTemplates || {});
  const mixedBest = costBreakdown.mixedPlan?.selectedTier;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Executive Overview"
        title={workload.appName}
        description="Live summary of your architecture recommendation, 5-way ABES Cloud monthly cost comparison, 24-hour elasticity savings, and break-even trajectory."
        actions={
          <>
            <Link to="/configure" className="cw-btn-outline">
              <SlidersHorizontal className="w-4 h-4" />
              Edit Workload
            </Link>
            <Link to="/simulator" className="cw-btn-primary">
              Elasticity Lab
              <ArrowRight className="w-4 h-4" />
            </Link>
          </>
        }
      />

      {/* Quick Sample Template Switcher */}
      {templates.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-navy-700/70 mr-1">
            Quick sample templates:
          </span>
          {templates.map((tpl) => {
            const active = workload.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                onClick={() => applyTemplate(tpl.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
                  active
                    ? "bg-navy-900 text-ivory-50 border-navy-900"
                    : "bg-white text-navy-800 border-ivory-300 hover:border-tealaccent-500 hover:text-tealaccent-700"
                }`}
              >
                {tpl.name}
                {tpl.badge === "Sample Data" && (
                  <span className="ml-1.5 opacity-65 text-[10px]">Sample</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Cheapest Monthly Option"
          value={formatINR(sum.cheapestTotalCost)}
          badge={cheapest?.shortName}
          subtext={`Saves up to ${formatINR(sum.maxMonthlySavings)}/mo vs ${sum.mostExpensiveOptionName}`}
          icon={Wallet}
          accent="teal"
        />
        <StatCard
          label="Recommended Architecture"
          value={`${recommendations.serviceModel.recommended} / ${recommendations.deploymentModel.recommended}`}
          subtext={`Rules ${recommendations.triggeredRules.join(" & ")} matched`}
          icon={Compass}
          accent="navy"
        />
        <StatCard
          label="Elasticity Savings"
          value={formatINR(sim.savingsMonthly)}
          badge={`${sim.savingsPct}%`}
          subtext={`Auto-scale vs fixed ${sim.peakInstances} peak instances`}
          icon={TrendingDown}
          accent="teal"
        />
        <StatCard
          label="SLA Breach Window"
          value={`${sim.slaBreachCount} hr${sim.slaBreachCount === 1 ? "" : "s"}`}
          subtext={
            sim.slaBreachCount > 0
              ? `At ${sim.slaBreachLabels.slice(0, 3).join(", ")} (1h scale-up lag)`
              : "Zero breaches under 1-hour scale-up delay"
          }
          icon={AlertTriangle}
          accent={sim.slaBreachCount > 0 ? "amber" : "teal"}
        />
      </div>

      {/* Main Split Grid: Cost Breakdown + Recommendation Card */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 cw-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Monthly Cost Breakdown (Compute + Storage + Egress)
              </h2>
              <p className="text-xs text-navy-700/70">
                ABES Cloud rate card normalized to 30 days (720 hours)
              </p>
            </div>
            <Link
              to="/costs"
              className="text-xs font-semibold text-tealaccent-700 hover:underline inline-flex items-center gap-1"
            >
              Full comparison <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <CostBreakdownChart options={costBreakdown.options} height={295} stacked />
        </div>

        {/* Right Compact Decision Summary */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="cw-card p-5 bg-navy-900 text-ivory-50 flex-1 flex flex-col justify-between gap-4 border-navy-800">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Badge variant="teal">Active Match</Badge>
                <span className="text-[11px] font-mono text-navy-200">
                  {recommendations.triggeredRules.join(" • ")}
                </span>
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-white">
                {recommendations.serviceModel.recommended} on{" "}
                {recommendations.deploymentModel.recommended} Cloud
              </h3>
              <p className="text-xs text-navy-100/80 mt-2 leading-relaxed">
                {recommendations.serviceModel.summary}
              </p>
              <p className="text-xs text-navy-100/80 mt-2 leading-relaxed">
                {recommendations.deploymentModel.summary}
              </p>
            </div>
            <div className="pt-3 border-t border-navy-700/70 flex items-center justify-between">
              <Link
                to="/recommendation"
                className="text-xs font-semibold text-tealaccent-400 hover:text-tealaccent-300 inline-flex items-center gap-1"
              >
                Why other models lost <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/how-we-decide"
                className="text-[11px] text-navy-200 hover:text-white underline"
              >
                All rules
              </Link>
            </div>
          </div>

          {mixedBest && (
            <div className="cw-card p-5 space-y-2">
              <div className="flex items-center gap-2 text-tealaccent-700">
                <Sparkles className="w-4 h-4" />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Bonus • Mixed Plan Winner
                </span>
              </div>
              <p className="text-sm font-bold text-navy-900">
                {mixedBest.reservedInstances} Reserved + On-Demand Peak ({mixedBest.tierName})
              </p>
              <p className="text-xs text-navy-700/80 leading-relaxed">
                Total with storage & egress:{" "}
                <strong className="text-navy-900">{formatINR(mixedBest.totalWithAddons)}/mo</strong>{" "}
                (compute {formatINR(mixedBest.totalCompute)}/mo).
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Secondary Split: Traffic & Break-Even Preview */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 cw-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                24-Hour Traffic vs Available Capacity
              </h2>
              <p className="text-xs text-navy-700/70">
                Target: {elasticityResults.config.label} • Red bars mark SLA breaches
              </p>
            </div>
            <Link
              to="/simulator"
              className="text-xs font-semibold text-tealaccent-700 hover:underline inline-flex items-center gap-1"
            >
              Simulate <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <HourlyTrafficChart hourly={elasticityResults.hourly} height={250} />
        </div>

        <div className="lg:col-span-6 cw-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Bonus • On-Premise Break-Even Curve (48 Months)
              </h2>
              <p className="text-xs text-navy-700/70">
                Upfront {formatINR(breakEvenAnalysis.upfrontCapex)} capex vs monthly cloud spend
              </p>
            </div>
            <Link
              to="/costs"
              className="text-xs font-semibold text-tealaccent-700 hover:underline inline-flex items-center gap-1"
            >
              Details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <BreakEvenChart breakEvenAnalysis={breakEvenAnalysis} height={250} />
        </div>
      </div>

      {/* Compact System Parameters Strip */}
      <div className="cw-card px-5 py-4 flex flex-wrap items-center justify-between gap-4 bg-ivory-50">
        <div className="flex items-center gap-2 text-xs text-navy-800">
          <Layers className="w-4 h-4 text-tealaccent-600" />
          <span>
            <strong>Peak / Avg Ratio:</strong> {sum.peakToAvgRatio}× ({sum.peakRps} / {sum.avgRps} req/s)
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-navy-800">
          <Server className="w-4 h-4 text-tealaccent-600" />
          <span>
            <strong>IaaS Tier:</strong> {sum.selectedIaasTierName} • <strong>Storage:</strong>{" "}
            {sum.storageGB} GB • <strong>Egress:</strong> {sum.dataOutGB} GB
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-navy-800">
          <Clock className="w-4 h-4 text-tealaccent-600" />
          <span>
            <strong>Rules:</strong> 70% Util • Min 1 Inst • 1h Delay • 720h/mo
          </span>
        </div>
      </div>
    </div>
  );
}
