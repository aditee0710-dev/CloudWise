import React from "react";
import {
  Activity,
  AlertTriangle,
  Clock,
  TrendingDown,
  Gauge,
  RefreshCw,
} from "lucide-react";
import { useWorkload } from "../hooks/useWorkload";
import { StatCard } from "../components/common/StatCard";
import { Badge, LoadingSpinner, SectionHeader } from "../components/common/UiPrimitives";
import {
  HourlyTrafficChart,
  InstancesComparisonChart,
  CostScalingCompareChart,
} from "../components/charts/ElasticityCharts";
import { formatINR } from "../services/format";

export function ElasticitySimulatorPage() {
  const { workload, setWorkload, estimate, runEstimate, loading } = useWorkload();

  if (!estimate && loading) return <LoadingSpinner />;
  if (!estimate) return null;

  const { elasticityResults } = estimate;
  const { config, summary, hourly, delayExplanation } = elasticityResults;

  async function updateSimOption(patch) {
    const next = { ...workload, ...patch };
    setWorkload(next);
    await runEstimate({
      ...next,
      users: Number(next.users),
      storageGB: Number(next.storageGB),
      dataOutGB: Number(next.dataOutGB),
      traffic: next.traffic.map(Number),
    });
  }

  function handleHourChange(hour, val) {
    const num = Math.max(0, Number(val) || 0);
    const nextTraffic = [...workload.traffic];
    nextTraffic[hour] = num;
    setWorkload((prev) => ({ ...prev, templateId: "custom", traffic: nextTraffic }));
  }

  async function applyTrafficSimulation() {
    await runEstimate({
      ...workload,
      users: Number(workload.users),
      storageGB: Number(workload.storageGB),
      dataOutGB: Number(workload.dataOutGB),
      traffic: workload.traffic.map(Number),
    });
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 4 • Elasticity Lab"
        title="24-Hour Elasticity Simulator"
        description="Interactive simulation showing how instance counts scale hour-by-hour with a mandatory 1-hour scale-up delay, minimum 1 instance floor, and SLA breach detection."
        actions={
          <button
            onClick={applyTrafficSimulation}
            disabled={loading}
            className="cw-btn-accent"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Re-run Simulation
          </button>
        }
      />

      {/* Simulation Controls Bar */}
      <div className="cw-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-700/70 mb-1">
              Instance Type to Simulate
            </label>
            <select
              value={workload.simulationTarget}
              onChange={(e) => updateSimOption({ simulationTarget: e.target.value })}
              className="cw-input !py-1.5 !px-3 text-xs w-auto min-w-[230px]"
            >
              <option value="auto">Auto (Match Recommended Model)</option>
              <option value="small">IaaS Small VM (₹4/hr • 100 req/s)</option>
              <option value="medium">IaaS Medium VM (₹8/hr • 200 req/s)</option>
              <option value="large">IaaS Large VM (₹16/hr • 400 req/s)</option>
              <option value="paas">PaaS App Instance (₹6/hr • 150 req/s)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-700/70 mb-1">
              Hour 00:00 Initial State
            </label>
            <select
              value={workload.cyclicDelay ? "cyclic" : "cold"}
              onChange={(e) => updateSimOption({ cyclicDelay: e.target.value === "cyclic" })}
              className="cw-input !py-1.5 !px-3 text-xs w-auto"
            >
              <option value="cold">Cold Start (Min 1 instance)</option>
              <option value="cyclic">Steady-State Wrap (From 23:00)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="softNavy">{config.label}</Badge>
          <Badge variant="softTeal">Eff. Cap: {config.effectiveCapacityPerInstance} req/s @ 70%</Badge>
          <Badge variant="ivory">₹{config.hourlyRate}/inst-hr</Badge>
        </div>
      </div>

      {/* 1-Hour Delay Explanation Callout */}
      <div className="cw-card p-4 bg-amber-50/75 border-amber-200 flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          <strong className="font-bold">How the 1-Hour Scale-Up Delay Works: </strong>
          {delayExplanation}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Money Saved via Scaling"
          value={formatINR(summary.savingsMonthly)}
          badge={`${summary.savingsPct}%`}
          subtext={`Auto: ${formatINR(summary.autoScaleMonthlyCost)} vs Fixed: ${formatINR(summary.fixedPeakMonthlyCost)}/mo`}
          icon={TrendingDown}
          accent="teal"
        />
        <StatCard
          label="Fixed Provisioning Waste"
          value={`${summary.fixedWastePct}%`}
          subtext={`Auto-scaling cuts idle waste to ${summary.autoScaleWastePct}% (saved ${summary.wasteReductionPct} pts)`}
          icon={Gauge}
          accent="navy"
        />
        <StatCard
          label="SLA Breach Hours"
          value={`${summary.slaBreachCount} / 24`}
          subtext={
            summary.slaBreachCount > 0
              ? `Breached at: ${summary.slaBreachLabels.join(", ")}`
              : "All 24 hours served within 70% target"
          }
          icon={AlertTriangle}
          accent={summary.slaBreachCount > 0 ? "red" : "teal"}
        />
        <StatCard
          label="Peak vs Auto Inst-Hrs"
          value={`${summary.totalAutoInstanceHoursDay} / ${summary.totalFixedInstanceHoursDay}`}
          subtext={`Daily instance-hours • Peak: ${summary.peakInstances} inst @ ${summary.peakRps} req/s`}
          icon={Activity}
          accent="slate"
        />
      </div>

      {/* Interactive Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cw-card p-6">
          <h2 className="text-base font-bold text-navy-900">
            Required vs Available Instances (1-Hr Delay)
          </h2>
          <p className="text-xs text-navy-700/70 mb-4">
            Red dots mark exact hours where demand exceeded available capacity due to scale-up lag.
          </p>
          <InstancesComparisonChart hourly={hourly} height={280} />
        </div>

        <div className="cw-card p-6">
          <h2 className="text-base font-bold text-navy-900">
            Hourly Traffic Curve vs Effective Capacity
          </h2>
          <p className="text-xs text-navy-700/70 mb-4">
            Teal = healthy hours, Red = SLA breach hours where traffic &gt; available × 70% cap.
          </p>
          <HourlyTrafficChart hourly={hourly} height={280} />
        </div>
      </div>

      <div className="cw-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">
              Fixed Peak Provisioning vs Auto-Scaling Run-Rate Cost
            </h2>
            <p className="text-xs text-navy-700/70">
              Monthly equivalent run-rate if each hour repeated across 30 days. Shaded gap = elasticity savings.
            </p>
          </div>
          <Badge variant="softTeal">
            Avg Utilisation: {summary.averageUtilizationPct}%
          </Badge>
        </div>
        <CostScalingCompareChart hourly={hourly} height={270} />
      </div>

      {/* Compact Editable 24-Hour Strip inside Simulator */}
      <div className="cw-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-navy-900">Quick-Edit 24 Traffic Values</h3>
            <p className="text-xs text-navy-700/70">
              Tweak spikes below and click <strong>Re-run Simulation</strong> to watch SLA breaches update live.
            </p>
          </div>
          <button
            onClick={applyTrafficSimulation}
            disabled={loading}
            className="cw-btn-primary !py-1.5 !px-3.5 text-xs"
          >
            Update Charts
          </button>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
          {workload.traffic.map((val, hour) => (
            <label
              key={hour}
              className="rounded-lg border border-ivory-300 bg-ivory-50 px-2 py-1.5 flex flex-col focus-within:border-tealaccent-600 focus-within:bg-white"
            >
              <span className="text-[10px] font-mono text-navy-700/70">
                {String(hour).padStart(2, "0")}h
              </span>
              <input
                type="number"
                min="0"
                value={val}
                onChange={(e) => handleHourChange(hour, e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-navy-900 outline-none tabular-nums"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Hour-by-Hour Telemetry Table */}
      <div className="cw-card overflow-hidden">
        <div className="px-6 py-4 border-b border-ivory-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy-900">Hour-by-Hour Simulation Log</h2>
            <p className="text-xs text-navy-700/70">
              Formula: required = max(1, ceil(traffic / ({config.capacityRps} × 0.70)))
            </p>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-ivory-100 text-[10px] uppercase tracking-wider text-navy-700 border-b border-ivory-200">
              <tr>
                <th className="px-4 py-3">Hour</th>
                <th className="px-3 py-3 text-right">Traffic (req/s)</th>
                <th className="px-3 py-3 text-right">Required</th>
                <th className="px-3 py-3 text-right">Available</th>
                <th className="px-3 py-3 text-right">Fixed Peak</th>
                <th className="px-3 py-3 text-right">Eff. Cap (70%)</th>
                <th className="px-3 py-3 text-right">Util %</th>
                <th className="px-3 py-3 text-right">Auto Cost/hr</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200 tabular-nums">
              {hourly.map((row) => (
                <tr
                  key={row.hour}
                  className={row.isSlaBreach ? "bg-red-50/70" : "bg-white hover:bg-ivory-50"}
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-navy-900">{row.label}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{row.trafficRps}</td>
                  <td className="px-3 py-2.5 text-right">{row.requiredInstances}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-tealaccent-700">
                    {row.availableInstances}
                  </td>
                  <td className="px-3 py-2.5 text-right text-navy-700/70">
                    {row.fixedPeakInstances}
                  </td>
                  <td className="px-3 py-2.5 text-right">{row.effectiveCapacityRps}</td>
                  <td className="px-3 py-2.5 text-right">{row.utilizationPct}%</td>
                  <td className="px-3 py-2.5 text-right">{formatINR(row.autoScaleHourlyCost)}</td>
                  <td className="px-4 py-2.5">
                    {row.isSlaBreach ? (
                      <Badge variant="red">
                        SLA Breach (+{row.requestedForNextHour} next hr)
                      </Badge>
                    ) : row.status === "Scaled Down" ? (
                      <Badge variant="softNavy">Scaled Down</Badge>
                    ) : (
                      <Badge variant="softTeal">Healthy</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
