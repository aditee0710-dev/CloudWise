import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { GitCompareArrows, Database, Loader2 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { cloudwiseApi, extractErrorMessage } from "../services/api";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  SectionHeader,
} from "../components/common/UiPrimitives";
import { formatINR, formatINRCompact } from "../services/format";

export function ScenarioComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [scenarios, setScenarios] = useState([]);
  const [idA, setIdA] = useState(searchParams.get("a") || "");
  const [idB, setIdB] = useState(searchParams.get("b") || "");
  const [loadingList, setLoadingList] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadList() {
      setLoadingList(true);
      setError(null);
      try {
        const res = await cloudwiseApi.getScenarios();
        if (!active) return;
        const list = res.scenarios || [];
        setScenarios(list);
        if (!searchParams.get("a") && list.length >= 1) setIdA(list[0]._id);
        if (!searchParams.get("b") && list.length >= 2) setIdB(list[1]._id);
      } catch (err) {
        if (active) setError(extractErrorMessage(err));
      } finally {
        if (active) setLoadingList(false);
      }
    }
    loadList();
    return () => {
      active = false;
    };
  }, []);

  async function runCompare(a = idA, b = idB) {
    if (!a || !b || a === b) return;
    setComparing(true);
    setError(null);
    setSearchParams({ a, b });
    try {
      const data = await cloudwiseApi.compareScenarios(a, b);
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
      setResult(null);
    } finally {
      setComparing(false);
    }
  }

  useEffect(() => {
    if (scenarios.length >= 2 && idA && idB && idA !== idB && !result && !comparing) {
      runCompare(idA, idB);
    }
  }, [scenarios.length, idA, idB]);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Side-by-Side Analysis"
        title="Compare Saved Scenarios"
        description="Select any two scenarios stored in MongoDB Atlas to compare monthly costs, architecture recommendations, traffic patterns, and elasticity savings."
      />

      {error && <ErrorBanner title="Comparison Notice" message={error} variant="warning" />}

      {loadingList ? (
        <LoadingSpinner label="Loading saved scenarios..." />
      ) : scenarios.length < 2 ? (
        <EmptyState
          icon={Database}
          title={
            error
              ? "MongoDB Connection Required"
              : "Save at least 2 scenarios to compare"
          }
          description={
            error
              ? "Connect MongoDB Atlas via MONGODB_URI in backend/.env to store and compare scenarios."
              : `You currently have ${scenarios.length} saved scenario${scenarios.length === 1 ? "" : "s"}. Save another workload from the Workload Setup page to enable side-by-side comparison.`
          }
          action={
            <Link to="/configure" className="cw-btn-accent">
              Configure & Save Scenario
            </Link>
          }
        />
      ) : (
        <>
          {/* Picker Bar */}
          <div className="cw-card p-5 grid md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label className="cw-label">Scenario A (Navy)</label>
              <select
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="cw-input"
              >
                {scenarios.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.appName} ({s.users} users)
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label className="cw-label">Scenario B (Teal)</label>
              <select
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="cw-input"
              >
                {scenarios.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.appName} ({s.users} users)
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                onClick={() => runCompare()}
                disabled={comparing || !idA || !idB || idA === idB}
                className="cw-btn-accent w-full"
              >
                {comparing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <GitCompareArrows className="w-4 h-4" />
                )}
                Compare
              </button>
            </div>
          </div>

          {result && (
            <div className="space-y-6">
              {/* Winner Banner */}
              <div className="cw-card p-5 bg-navy-900 text-ivory-50 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-tealaccent-400">
                    Cheapest Monthly Winner
                  </p>
                  <h2 className="text-xl font-extrabold text-white mt-0.5">
                    {result.comparison.cheaperScenario}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-navy-200">Monthly Difference</p>
                  <p className="text-2xl font-extrabold text-tealaccent-400 tabular-nums">
                    {formatINR(result.comparison.monthlyDifference)}/mo
                  </p>
                </div>
              </div>

              {/* Charts */}
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="cw-card p-6">
                  <h3 className="text-base font-bold text-navy-900 mb-3">
                    5-Model Cost Comparison
                  </h3>
                  <div style={{ width: "100%", height: 280 }}>
                    <ResponsiveContainer>
                      <BarChart data={result.comparison.optionsComparison}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
                        <XAxis dataKey="shortName" tick={{ fill: "#193759", fontSize: 11 }} />
                        <YAxis tickFormatter={formatINRCompact} tick={{ fill: "#4A607A", fontSize: 11 }} width={58} />
                        <Tooltip formatter={(val) => formatINR(val)} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar dataKey="scenarioACost" name={result.scenarioA.appName} fill="#0F2744" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="scenarioBCost" name={result.scenarioB.appName} fill="#0D9488" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cw-card p-6">
                  <h3 className="text-base font-bold text-navy-900 mb-3">
                    24-Hour Traffic Curves (req/s)
                  </h3>
                  <div style={{ width: "100%", height: 280 }}>
                    <ResponsiveContainer>
                      <LineChart data={result.comparison.trafficComparison}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAE2D4" vertical={false} />
                        <XAxis dataKey="label" interval={2} tick={{ fill: "#4A607A", fontSize: 11 }} />
                        <YAxis tick={{ fill: "#4A607A", fontSize: 11 }} width={42} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Line type="monotone" dataKey="scenarioARps" name={result.scenarioA.appName} stroke="#0F2744" strokeWidth={2.4} dot={false} />
                        <Line type="monotone" dataKey="scenarioBRps" name={result.scenarioB.appName} stroke="#0D9488" strokeWidth={2.4} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Table */}
              <div className="cw-card overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-ivory-100 text-[11px] uppercase tracking-wider text-navy-700">
                    <tr>
                      <th className="px-5 py-3">Metric</th>
                      <th className="px-5 py-3">{result.scenarioA.appName}</th>
                      <th className="px-5 py-3">{result.scenarioB.appName}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-200">
                    <tr>
                      <td className="px-5 py-3 font-semibold text-navy-800">Service / Deployment</td>
                      <td className="px-5 py-3">
                        <Badge variant="softNavy">
                          {result.scenarioA.recommendations.serviceModel.recommended} /{" "}
                          {result.scenarioA.recommendations.deploymentModel.recommended}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant="softTeal">
                          {result.scenarioB.recommendations.serviceModel.recommended} /{" "}
                          {result.scenarioB.recommendations.deploymentModel.recommended}
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-semibold text-navy-800">Users / Storage / Egress</td>
                      <td className="px-5 py-3 tabular-nums">
                        {result.scenarioA.users} / {result.scenarioA.storageGB} GB / {result.scenarioA.dataOutGB} GB
                      </td>
                      <td className="px-5 py-3 tabular-nums">
                        {result.scenarioB.users} / {result.scenarioB.storageGB} GB / {result.scenarioB.dataOutGB} GB
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-semibold text-navy-800">Cheapest Total / mo</td>
                      <td className="px-5 py-3 font-bold tabular-nums">
                        {formatINR(result.scenarioA.costBreakdown.summary.cheapestTotalCost)}{" "}
                        <span className="text-xs font-normal text-navy-700/70">
                          ({result.scenarioA.costBreakdown.summary.cheapestOptionName})
                        </span>
                      </td>
                      <td className="px-5 py-3 font-bold tabular-nums">
                        {formatINR(result.scenarioB.costBreakdown.summary.cheapestTotalCost)}{" "}
                        <span className="text-xs font-normal text-navy-700/70">
                          ({result.scenarioB.costBreakdown.summary.cheapestOptionName})
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-semibold text-navy-800">Peak / Avg RPS</td>
                      <td className="px-5 py-3 tabular-nums">
                        {result.comparison.metrics.peakRps.a} / {result.comparison.metrics.avgRps.a}
                      </td>
                      <td className="px-5 py-3 tabular-nums">
                        {result.comparison.metrics.peakRps.b} / {result.comparison.metrics.avgRps.b}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-semibold text-navy-800">Elasticity Savings</td>
                      <td className="px-5 py-3 tabular-nums">
                        {formatINR(result.comparison.metrics.elasticitySavings.a)}/mo
                      </td>
                      <td className="px-5 py-3 tabular-nums">
                        {formatINR(result.comparison.metrics.elasticitySavings.b)}/mo
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-semibold text-navy-800">SLA Breach Hours</td>
                      <td className="px-5 py-3">{result.comparison.metrics.slaBreaches.a} hr(s)</td>
                      <td className="px-5 py-3">{result.comparison.metrics.slaBreaches.b} hr(s)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
