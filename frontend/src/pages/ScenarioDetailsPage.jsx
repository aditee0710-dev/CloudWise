import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  FileDown,
  Upload,
  Trash2,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { cloudwiseApi, extractErrorMessage } from "../services/api";
import { useWorkload } from "../hooks/useWorkload";
import { useToast } from "../components/common/ToastContext";
import {
  Badge,
  ErrorBanner,
  LoadingSpinner,
  SectionHeader,
} from "../components/common/UiPrimitives";
import { CostBreakdownChart } from "../components/charts/CostBarChart";
import { InstancesComparisonChart } from "../components/charts/ElasticityCharts";
import { exportEstimatePdf } from "../services/pdfExport";
import { formatDateTime, formatINR } from "../services/format";

export function ScenarioDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loadScenarioIntoWorkspace } = useWorkload();
  const { showToast } = useToast();

  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await cloudwiseApi.getScenarioById(id);
        if (active) setScenario(res.scenario);
      } catch (err) {
        if (active) setError(extractErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  function handleCopyLink() {
    const shareUrl = `${window.location.origin}/scenario/${id}`;
    navigator.clipboard?.writeText(shareUrl);
    showToast("Shareable URL copied!", "success");
  }

  function handleLoadIntoEditor() {
    loadScenarioIntoWorkspace(scenario);
    showToast(`Loaded "${scenario.appName}" into active workspace.`, "info");
    navigate("/dashboard");
  }

  function handlePdf() {
    const estimateShape = {
      input: {
        appName: scenario.appName,
        users: scenario.users,
        storageGB: scenario.storageGB,
        dataOutGB: scenario.dataOutGB,
        traffic: scenario.traffic,
      },
      recommendations: scenario.recommendations,
      costBreakdown: scenario.costBreakdown,
      elasticityResults: scenario.elasticityResults,
      breakEvenAnalysis: scenario.breakEvenAnalysis,
    };
    exportEstimatePdf(estimateShape);
    showToast("PDF report downloaded.", "success");
  }

  async function handleDelete() {
    if (!window.confirm(`Permanently delete "${scenario.appName}"?`)) return;
    setDeleting(true);
    try {
      await cloudwiseApi.deleteScenario(id);
      showToast("Scenario deleted.", "info");
      navigate("/scenarios");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
      setDeleting(false);
    }
  }

  if (loading) return <LoadingSpinner label="Fetching saved scenario..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/scenarios" className="cw-btn-ghost !px-0">
          <ArrowLeft className="w-4 h-4" /> Back to Saved Scenarios
        </Link>
        <ErrorBanner title="Could not load scenario" message={error} />
      </div>
    );
  }
  if (!scenario) return null;

  const { recommendations, costBreakdown, elasticityResults } = scenario;
  const sum = costBreakdown?.summary || {};
  const simSum = elasticityResults?.summary || {};

  return (
    <div className="space-y-6">
      <Link to="/scenarios" className="cw-btn-ghost !px-0 text-xs">
        <ArrowLeft className="w-4 h-4" /> Back to Saved Scenarios
      </Link>

      <SectionHeader
        eyebrow={`Shareable Scenario • /scenario/${scenario._id}`}
        title={scenario.appName}
        description={`Saved ${formatDateTime(scenario.createdAt)} • ${scenario.users} users • ${scenario.storageGB} GB storage • ${scenario.dataOutGB} GB transfer out`}
        actions={
          <>
            <button onClick={handleCopyLink} className="cw-btn-outline text-xs">
              <Copy className="w-3.5 h-3.5" /> Copy Link
            </button>
            <button onClick={handlePdf} className="cw-btn-outline text-xs">
              <FileDown className="w-3.5 h-3.5" /> PDF Report
            </button>
            <button onClick={handleLoadIntoEditor} className="cw-btn-accent text-xs">
              <Upload className="w-3.5 h-3.5" /> Load & Edit
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="p-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition"
              title="Delete scenario"
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </>
        }
      />

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cw-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-navy-700/70">
            Service Model
          </p>
          <p className="text-xl font-extrabold text-navy-900 mt-1">
            {recommendations.serviceModel.recommended}
          </p>
          <Badge variant="softNavy" className="mt-2">
            Rule {recommendations.serviceModel.ruleId}
          </Badge>
        </div>
        <div className="cw-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-navy-700/70">
            Deployment Model
          </p>
          <p className="text-xl font-extrabold text-navy-900 mt-1">
            {recommendations.deploymentModel.recommended} Cloud
          </p>
          <Badge variant="softTeal" className="mt-2">
            Rule {recommendations.deploymentModel.ruleId}
          </Badge>
        </div>
        <div className="cw-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-navy-700/70">
            Cheapest Option
          </p>
          <p className="text-xl font-extrabold text-tealaccent-700 mt-1 tabular-nums">
            {formatINR(sum.cheapestTotalCost)}/mo
          </p>
          <p className="text-xs text-navy-700/75 mt-1">{sum.cheapestOptionName}</p>
        </div>
        <div className="cw-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-navy-700/70">
            Elasticity Savings
          </p>
          <p className="text-xl font-extrabold text-navy-900 mt-1 tabular-nums">
            {formatINR(simSum.savingsMonthly)}/mo
          </p>
          <p className="text-xs text-navy-700/75 mt-1">
            {simSum.savingsPct}% saved • {simSum.slaBreachCount} breach hr(s)
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cw-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-3">Monthly Cost Comparison</h2>
          <CostBreakdownChart options={costBreakdown.options} height={270} stacked />
        </div>
        <div className="cw-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-3">
            Elasticity Scaling (1-Hr Scale-Up Delay)
          </h2>
          <InstancesComparisonChart hourly={elasticityResults.hourly} height={270} />
        </div>
      </div>

      {/* Rationale */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cw-card p-6 space-y-3">
          <h3 className="text-sm font-bold text-navy-900">
            Why {recommendations.serviceModel.recommended}
          </h3>
          <ul className="space-y-2 text-xs text-navy-800">
            {recommendations.serviceModel.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-tealaccent-600 shrink-0 mt-0.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="cw-card p-6 space-y-3">
          <h3 className="text-sm font-bold text-navy-900">
            Why {recommendations.deploymentModel.recommended} Cloud
          </h3>
          <ul className="space-y-2 text-xs text-navy-800">
            {recommendations.deploymentModel.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-tealaccent-600 shrink-0 mt-0.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
