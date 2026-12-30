import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  RotateCcw,
  BookmarkPlus,
  Play,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useWorkload } from "../hooks/useWorkload";
import { useToast } from "../components/common/ToastContext";
import { Badge, SectionHeader, ErrorBanner } from "../components/common/UiPrimitives";
import { TrafficPreviewChart } from "../components/charts/WorkloadCharts";
import { cloudwiseApi, extractErrorMessage } from "../services/api";
import { hourLabel } from "../services/format";

export function WorkloadConfigPage() {
  const {
    config,
    workload,
    setWorkload,
    runEstimate,
    applyTemplate,
    loading,
    validationErrors,
  } = useWorkload();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [localErrors, setLocalErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const templates = Object.values(config?.trafficTemplates || {});
  const workloadTypes = config?.workloadTypes || [
    { id: "custom-web", label: "Custom Web Application" },
    { id: "api-backend", label: "REST API / Microservices" },
    { id: "standard-saas", label: "Standard Ready-Made Software" },
    { id: "campus-portal", label: "Campus Portal / ERP" },
    { id: "legacy-enterprise", label: "Legacy / Kernel-Level System" },
    { id: "batch-analytics", label: "Data Processing / Analytics" },
    { id: "iot-streaming", label: "IoT / Real-Time Telemetry" },
  ];

  function updateField(key, value) {
    setWorkload((prev) => ({ ...prev, [key]: value }));
    setLocalErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function updateTrafficHour(hour, rawVal) {
    const num = rawVal === "" ? "" : Number(rawVal);
    setWorkload((prev) => {
      const nextTraffic = [...prev.traffic];
      nextTraffic[hour] = rawVal === "" ? 0 : Number.isFinite(num) ? num : 0;
      return { ...prev, templateId: "custom", traffic: nextTraffic };
    });
  }

  function validateClient() {
    const errs = {};
    if (!workload.appName || workload.appName.trim().length < 2) {
      errs.appName = "Application name must be at least 2 characters.";
    }
    if (!Number.isInteger(Number(workload.users)) || Number(workload.users) < 1) {
      errs.users = "Users must be a whole number ≥ 1.";
    }
    if (workload.storageGB === "" || Number(workload.storageGB) < 0) {
      errs.storageGB = "Storage must be 0 GB or greater.";
    }
    if (workload.dataOutGB === "" || Number(workload.dataOutGB) < 0) {
      errs.dataOutGB = "Data transfer out must be 0 GB or greater.";
    }
    if (workload.traffic.some((v) => Number(v) < 0 || !Number.isFinite(Number(v)))) {
      errs.traffic = "All 24 hourly traffic values must be non-negative numbers.";
    }
    setLocalErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function buildPayload() {
    return {
      ...workload,
      appName: workload.appName.trim(),
      users: Number(workload.users),
      storageGB: Number(workload.storageGB),
      dataOutGB: Number(workload.dataOutGB),
      traffic: workload.traffic.map((v) => Number(v)),
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateClient()) {
      showToast("Please fix the highlighted input errors.", "error");
      return;
    }
    const res = await runEstimate(buildPayload());
    if (res.ok) {
      showToast("CloudWise estimate updated!", "success");
      navigate("/dashboard");
    }
  }

  async function handleSaveScenario() {
    if (!validateClient()) {
      showToast("Please fix the highlighted input errors before saving.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      await runEstimate(payload);
      const res = await cloudwiseApi.saveScenario(payload);
      showToast(`Scenario "${res.scenario.appName}" saved to MongoDB Atlas!`, "success");
      navigate(`/scenario/${res.scenario._id}`);
    } catch (err) {
      showToast(extractErrorMessage(err), "error", 5000);
    } finally {
      setSaving(false);
    }
  }

  async function handleSelectTemplate(tplId) {
    await applyTemplate(tplId);
    setLocalErrors({});
    showToast("Loaded sample template and recalculated.", "info");
  }

  function scaleTraffic(multiplier) {
    setWorkload((prev) => ({
      ...prev,
      templateId: "custom",
      traffic: prev.traffic.map((v) => Math.max(0, Math.round(v * multiplier))),
    }));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <SectionHeader
        eyebrow="Step 1 • Workload Profile"
        title="Workload Configuration"
        description="Pick a ready-made sample template or enter your startup's exact users, 24-hour traffic curve, storage, data egress, and governance rules."
        actions={
          <>
            <button
              type="button"
              onClick={handleSaveScenario}
              disabled={saving || loading}
              className="cw-btn-outline"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookmarkPlus className="w-4 h-4" />
              )}
              Save to MongoDB
            </button>
            <button type="submit" disabled={loading} className="cw-btn-accent">
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Calculate Estimate
            </button>
          </>
        }
      />

      {validationErrors.length > 0 && (
        <ErrorBanner
          title="Backend Validation Failed"
          message={validationErrors.map((e) => `${e.field}: ${e.message}`).join(" • ")}
        />
      )}

      {/* Ready-Made Traffic Templates */}
      <div className="cw-card p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-tealaccent-600" />
            <h2 className="text-sm font-bold text-navy-900">Ready-Made Traffic Templates</h2>
          </div>
          <span className="text-[11px] font-medium text-navy-700/65">
            Templates use labeled sample data for quick demos
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {templates.map((tpl) => {
            const active = workload.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`text-left rounded-xl border p-3.5 transition ${
                  active
                    ? "bg-navy-900 text-ivory-50 border-navy-900 shadow-sm"
                    : "bg-ivory-50/70 text-navy-900 border-ivory-300 hover:border-tealaccent-500 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-bold">{tpl.name}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      active
                        ? "bg-tealaccent-600 text-white"
                        : "bg-tealaccent-50 text-tealaccent-700 border border-tealaccent-200"
                    }`}
                  >
                    {tpl.badge}
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-snug ${
                    active ? "text-navy-100/80" : "text-navy-700/75"
                  }`}
                >
                  {tpl.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Core Metadata + Governance */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 cw-card p-6 space-y-5">
          <h2 className="text-base font-bold text-navy-900">Application & Resource Sizing</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="cw-label" htmlFor="appName">
                Startup / Application Name
              </label>
              <input
                id="appName"
                type="text"
                value={workload.appName}
                onChange={(e) => updateField("appName", e.target.value)}
                placeholder="e.g., CampusKart Storefront"
                className="cw-input"
              />
              {localErrors.appName && (
                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {localErrors.appName}
                </p>
              )}
            </div>

            <div>
              <label className="cw-label" htmlFor="users">
                Number of Users
              </label>
              <input
                id="users"
                type="number"
                min="1"
                step="1"
                value={workload.users}
                onChange={(e) => updateField("users", e.target.value === "" ? "" : Number(e.target.value))}
                className="cw-input tabular-nums"
              />
              {localErrors.users && (
                <p className="text-xs text-red-600 mt-1">{localErrors.users}</p>
              )}
            </div>

            <div>
              <label className="cw-label" htmlFor="workloadType">
                Workload Type
              </label>
              <select
                id="workloadType"
                value={workload.workloadType}
                onChange={(e) => updateField("workloadType", e.target.value)}
                className="cw-input"
              >
                {workloadTypes.map((wt) => (
                  <option key={wt.id} value={wt.id}>
                    {wt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="cw-label" htmlFor="storageGB">
                Storage Required (GB / month)
              </label>
              <input
                id="storageGB"
                type="number"
                min="0"
                step="1"
                value={workload.storageGB}
                onChange={(e) =>
                  updateField("storageGB", e.target.value === "" ? "" : Number(e.target.value))
                }
                className="cw-input tabular-nums"
              />
              <p className="text-[11px] text-navy-700/60 mt-1">Billed at ₹2 per GB-month</p>
              {localErrors.storageGB && (
                <p className="text-xs text-red-600 mt-1">{localErrors.storageGB}</p>
              )}
            </div>

            <div>
              <label className="cw-label" htmlFor="dataOutGB">
                Data Transfer Out (GB / month)
              </label>
              <input
                id="dataOutGB"
                type="number"
                min="0"
                step="1"
                value={workload.dataOutGB}
                onChange={(e) =>
                  updateField("dataOutGB", e.target.value === "" ? "" : Number(e.target.value))
                }
                className="cw-input tabular-nums"
              />
              <p className="text-[11px] text-navy-700/60 mt-1">Billed at ₹5 per GB outbound</p>
              {localErrors.dataOutGB && (
                <p className="text-xs text-red-600 mt-1">{localErrors.dataOutGB}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="cw-label" htmlFor="iaasTier">
                IaaS VM Tier for Comparison
              </label>
              <select
                id="iaasTier"
                value={workload.iaasTier}
                onChange={(e) => updateField("iaasTier", e.target.value)}
                className="cw-input"
              >
                <option value="auto">Auto (Pick cheapest IaaS VM tier)</option>
                <option value="small">Small VM (₹4/hr • 100 req/s nominal • 70 eff.)</option>
                <option value="medium">Medium VM (₹8/hr • 200 req/s nominal • 140 eff.)</option>
                <option value="large">Large VM (₹16/hr • 400 req/s nominal • 280 eff.)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Decision Rule Questions */}
        <div className="lg:col-span-5 cw-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">Architecture Decision Inputs</h2>
            <p className="text-xs text-navy-700/70 mt-0.5">
              These flags drive our deterministic recommendation engine.
            </p>
          </div>

          {[
            {
              key: "osControlRequired",
              title: "Is OS-level control required?",
              desc: "Root/SSH access, custom kernel, drivers, or specialized OS packages.",
            },
            {
              key: "dataOnCampus",
              title: "Does data need to stay on campus?",
              desc: "Institutional compliance or sensitive records requiring campus residency.",
            },
            {
              key: "isPublicFacing",
              title: "Is this workload public-facing?",
              desc: "Combines with campus data to determine Hybrid vs Private cloud.",
            },
            {
              key: "sharedBySimilarOrgs",
              title: "Shared by similar organizations?",
              desc: "e.g., peer colleges or consortium startups sharing governance.",
            },
          ].map((item) => {
            const val = Boolean(workload[item.key]);
            return (
              <div
                key={item.key}
                className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-900">{item.title}</p>
                  <p className="text-[11px] text-navy-700/75 mt-0.5 leading-snug">{item.desc}</p>
                </div>
                <div className="inline-flex rounded-lg border border-ivory-300 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateField(item.key, true)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${
                      val
                        ? "bg-tealaccent-600 text-white"
                        : "text-navy-700 hover:bg-ivory-200"
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField(item.key, false)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${
                      !val
                        ? "bg-navy-900 text-ivory-50"
                        : "text-navy-700 hover:bg-ivory-200"
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 24-Hour Traffic Curve Editor */}
      <div className="cw-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-navy-900">
                24-Hour Traffic Curve (requests / second)
              </h2>
              <Badge variant={workload.templateId === "custom" ? "amber" : "softTeal"}>
                {workload.templateId === "custom" ? "Custom Edited" : "Sample Data"}
              </Badge>
            </div>
            <p className="text-xs text-navy-700/70 mt-0.5">
              Edit all 24 hourly values (00:00 to 23:00). Peak:{" "}
              <strong>{Math.max(...workload.traffic.map(Number))} req/s</strong> • Avg:{" "}
              <strong>
                {Math.round(
                  workload.traffic.reduce((s, n) => s + Number(n), 0) / 24
                )}{" "}
                req/s
              </strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => scaleTraffic(0.5)}
              className="cw-btn-outline !py-1.5 !px-3 text-xs"
            >
              ×0.5
            </button>
            <button
              type="button"
              onClick={() => scaleTraffic(1.5)}
              className="cw-btn-outline !py-1.5 !px-3 text-xs"
            >
              ×1.5
            </button>
            <button
              type="button"
              onClick={() => scaleTraffic(2)}
              className="cw-btn-outline !py-1.5 !px-3 text-xs"
            >
              ×2.0
            </button>
            <button
              type="button"
              onClick={() => handleSelectTemplate("college-erp")}
              className="cw-btn-ghost !py-1.5 !px-3 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        <TrafficPreviewChart traffic={workload.traffic.map(Number)} height={200} />

        {localErrors.traffic && (
          <p className="text-xs text-red-600 font-semibold">{localErrors.traffic}</p>
        )}

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
          {workload.traffic.map((val, hour) => (
            <label
              key={hour}
              className="rounded-xl border border-ivory-300 bg-ivory-50/70 px-2.5 py-2 flex flex-col gap-1 focus-within:border-tealaccent-600 focus-within:bg-white transition"
            >
              <span className="text-[10px] font-mono font-semibold text-navy-700/75">
                {hourLabel(hour)}
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={val}
                onChange={(e) => updateTrafficHour(hour, e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-navy-900 tabular-nums outline-none"
              />
            </label>
          ))}
        </div>
      </div>
    </form>
  );
}
