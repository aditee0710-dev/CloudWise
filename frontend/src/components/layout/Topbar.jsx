import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, FileDown, BookmarkPlus, SlidersHorizontal, Loader2 } from "lucide-react";
import { useWorkload } from "../../hooks/useWorkload";
import { useToast } from "../common/ToastContext";
import { cloudwiseApi, extractErrorMessage } from "../../services/api";
import { exportEstimatePdf } from "../../services/pdfExport";

export function Topbar({ onMenuClick }) {
  const { workload, estimate } = useWorkload();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  async function handleQuickSave() {
    if (!workload) return;
    setSaving(true);
    try {
      const res = await cloudwiseApi.saveScenario(workload);
      showToast(`Saved "${res.scenario.appName}" to MongoDB Atlas.`, "success");
      navigate(`/scenario/${res.scenario._id}`);
    } catch (err) {
      showToast(extractErrorMessage(err), "error", 5000);
    } finally {
      setSaving(false);
    }
  }

  function handleExportPdf() {
    if (!estimate) return;
    try {
      exportEstimatePdf(estimate);
      showToast("PDF report downloaded.", "success");
    } catch (err) {
      showToast("Could not generate PDF report.", "error");
    }
  }

  return (
    <header className="sticky top-0 z-20 h-16 bg-ivory-50/90 backdrop-blur-md border-b border-ivory-300/80 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl border border-ivory-300 bg-white text-navy-900 hover:bg-ivory-200 transition"
          aria-label="Open menu"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-tealaccent-700 hidden sm:inline">
              Active Workload
            </span>
            <span className="hidden sm:inline text-ivory-400">•</span>
            <h2 className="text-sm font-bold text-navy-900 truncate">
              {workload?.appName || "New Workload"}
            </h2>
          </div>
          {estimate && (
            <p className="text-[11px] text-navy-700/70 truncate">
              {workload.users} users • Peak {estimate.costBreakdown.summary.peakRps} req/s • Best:{" "}
              <span className="font-semibold text-tealaccent-700">
                {estimate.costBreakdown.summary.cheapestOptionName}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => navigate("/configure")}
          className="cw-btn-outline !py-2 !px-3 hidden md:inline-flex text-xs"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Edit Inputs
        </button>
        <button
          onClick={handleExportPdf}
          disabled={!estimate}
          className="cw-btn-outline !py-2 !px-3 text-xs"
          title="Download PDF Report"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export PDF</span>
        </button>
        <button
          onClick={handleQuickSave}
          disabled={saving || !estimate}
          className="cw-btn-accent !py-2 !px-3 text-xs"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <BookmarkPlus className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">Save Scenario</span>
        </button>
      </div>
    </header>
  );
}
