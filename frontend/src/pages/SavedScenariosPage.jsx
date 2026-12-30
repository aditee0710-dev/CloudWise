import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookmarkCheck,
  Trash2,
  ExternalLink,
  Copy,
  GitCompareArrows,
  BookmarkPlus,
  Loader2,
  RefreshCw,
  Database,
} from "lucide-react";
import { cloudwiseApi, extractErrorMessage } from "../services/api";
import { useWorkload } from "../hooks/useWorkload";
import { useToast } from "../components/common/ToastContext";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  SectionHeader,
} from "../components/common/UiPrimitives";
import { formatDateTime, formatINR } from "../services/format";

export function SavedScenariosPage() {
  const { workload, estimate, refreshHealth } = useWorkload();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  const fetchScenarios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await cloudwiseApi.getScenarios();
      setScenarios(data.scenarios || []);
    } catch (err) {
      setError(extractErrorMessage(err));
      setScenarios([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScenarios();
  }, [fetchScenarios]);

  async function handleSaveCurrent() {
    if (!workload) return;
    setSaving(true);
    try {
      const res = await cloudwiseApi.saveScenario(workload);
      showToast(`Saved "${res.scenario.appName}" to MongoDB Atlas.`, "success");
      await refreshHealth();
      await fetchScenarios();
    } catch (err) {
      showToast(extractErrorMessage(err), "error", 5000);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete saved scenario "${name}" from MongoDB?`)) return;
    setDeletingId(id);
    try {
      await cloudwiseApi.deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s._id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      showToast(`Deleted "${name}".`, "info");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setDeletingId(null);
    }
  }

  function handleCopyShare(id) {
    const url = `${window.location.origin}/scenario/${id}`;
    navigator.clipboard?.writeText(url);
    showToast("Shareable link copied to clipboard!", "success");
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  function goCompareSelected() {
    if (selectedIds.length !== 2) return;
    navigate(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="MongoDB Atlas Persistence"
        title="Saved Scenarios"
        description="Every scenario is stored permanently in MongoDB Atlas (never in server memory). Open shareable links or select any two to compare side by side."
        actions={
          <>
            <button onClick={fetchScenarios} className="cw-btn-outline">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            {selectedIds.length === 2 && (
              <button onClick={goCompareSelected} className="cw-btn-primary">
                <GitCompareArrows className="w-4 h-4" />
                Compare Selected (2)
              </button>
            )}
            <button
              onClick={handleSaveCurrent}
              disabled={saving || !estimate}
              className="cw-btn-accent"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookmarkPlus className="w-4 h-4" />
              )}
              Save Active Workload
            </button>
          </>
        }
      />

      {error && (
        <ErrorBanner
          title="MongoDB Atlas Not Connected"
          variant="warning"
          message={error}
          action={
            <button onClick={fetchScenarios} className="cw-btn-outline !py-1.5 !px-3 text-xs">
              Retry
            </button>
          }
        />
      )}

      {loading ? (
        <LoadingSpinner label="Loading saved scenarios from MongoDB..." />
      ) : scenarios.length === 0 && !error ? (
        <EmptyState
          icon={BookmarkCheck}
          title="No saved scenarios yet"
          description="Save your active workload estimate to MongoDB Atlas to get a shareable URL (/scenario/:id) and compare different architectures."
          action={
            <button onClick={handleSaveCurrent} disabled={saving} className="cw-btn-accent">
              <BookmarkPlus className="w-4 h-4" />
              Save Current Workload
            </button>
          }
        />
      ) : error && scenarios.length === 0 ? (
        <EmptyState
          icon={Database}
          title="Connect MongoDB Atlas to Enable Saved Scenarios"
          description="Add your free-tier M0 connection string as MONGODB_URI in backend/.env and restart the backend server. All calculation and simulator tools continue working without it."
          action={
            <Link to="/configure" className="cw-btn-outline">
              Back to Estimator
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {scenarios.map((sc) => {
            const isSelected = selectedIds.includes(sc._id);
            const sum = sc.costBreakdown?.summary || {};
            const rec = sc.recommendations || {};
            return (
              <div
                key={sc._id}
                className={`cw-card-hover p-5 flex flex-col justify-between gap-4 ${
                  isSelected ? "ring-2 ring-tealaccent-600 border-tealaccent-400" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-navy-900 truncate">
                        {sc.appName}
                      </h3>
                      <p className="text-[11px] text-navy-700/65">
                        {formatDateTime(sc.createdAt)}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(sc._id)}
                      className="w-4 h-4 accent-tealaccent-600 rounded cursor-pointer mt-1"
                      title="Select to compare"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="softNavy">{rec.serviceModel?.recommended || "—"}</Badge>
                    <Badge variant="softTeal">{rec.deploymentModel?.recommended || "—"}</Badge>
                    <Badge variant="ivory">{sc.users} users</Badge>
                  </div>

                  <div className="rounded-xl bg-ivory-100 border border-ivory-200 p-3 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-navy-700/70">
                        Cheapest Option
                      </p>
                      <p className="text-xs font-semibold text-navy-900">
                        {sum.cheapestOptionName || "—"}
                      </p>
                    </div>
                    <p className="text-lg font-extrabold text-tealaccent-700 tabular-nums">
                      {formatINR(sum.cheapestTotalCost)}
                      <span className="text-[11px] font-medium text-navy-700/65">/mo</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] text-navy-700">
                    <div>
                      <span className="block text-navy-700/60">Peak RPS</span>
                      <span className="font-bold text-navy-900">{sum.peakRps ?? 0}</span>
                    </div>
                    <div>
                      <span className="block text-navy-700/60">Storage</span>
                      <span className="font-bold text-navy-900">{sc.storageGB} GB</span>
                    </div>
                    <div>
                      <span className="block text-navy-700/60">Egress</span>
                      <span className="font-bold text-navy-900">{sc.dataOutGB} GB</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-ivory-200 flex items-center justify-between gap-2">
                  <Link
                    to={`/scenario/${sc._id}`}
                    className="cw-btn-primary !py-1.5 !px-3 text-xs flex-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Details
                  </Link>
                  <button
                    onClick={() => handleCopyShare(sc._id)}
                    className="cw-btn-outline !p-2"
                    title="Copy shareable URL"
                    aria-label="Copy shareable URL"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(sc._id, sc.appName)}
                    disabled={deletingId === sc._id}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition"
                    title="Delete scenario"
                    aria-label="Delete scenario"
                  >
                    {deletingId === sc._id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
