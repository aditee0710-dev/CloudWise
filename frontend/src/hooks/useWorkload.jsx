/**
 * Shared React Context holding:
 *  - Centralized rate card config from GET /api/config
 *  - Active workload input (auto-saved to localStorage for smooth UX across refreshes)
 *  - Latest server-calculated estimate from POST /api/estimate
 *  - Backend health/database status
 */
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { cloudwiseApi, extractErrorMessage } from "../services/api";
import { DEFAULT_WORKLOAD } from "../services/defaults";

const STORAGE_KEY = "cloudwise_active_workload_v1";
const WorkloadContext = createContext(null);

function loadStoredWorkload() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKLOAD;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.traffic) && parsed.traffic.length === 24) {
      return { ...DEFAULT_WORKLOAD, ...parsed };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_WORKLOAD;
}

export function WorkloadProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [health, setHealth] = useState(null);
  const [workload, setWorkloadState] = useState(loadStoredWorkload);
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [bootstrapped, setBootstrapped] = useState(false);
  const requestIdRef = useRef(0);

  const runEstimate = useCallback(async (payload) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setValidationErrors([]);
    try {
      const result = await cloudwiseApi.estimate(payload);
      if (reqId === requestIdRef.current) {
        setEstimate(result);
      }
      return { ok: true, data: result };
    } catch (err) {
      if (reqId === requestIdRef.current) {
        const msg = extractErrorMessage(err);
        setError(msg);
        if (Array.isArray(err?.response?.data?.errors)) {
          setValidationErrors(err.response.data.errors);
        }
      }
      return { ok: false, error: err };
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await cloudwiseApi.getHealth();
      setHealth(h);
      return h;
    } catch {
      setHealth({ status: "offline", database: { connected: false, state: "offline" } });
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const [cfgRes, healthRes] = await Promise.allSettled([
        cloudwiseApi.getConfig(),
        cloudwiseApi.getHealth(),
      ]);
      if (!active) return;

      if (cfgRes.status === "fulfilled") setConfig(cfgRes.value);
      if (healthRes.status === "fulfilled") {
        setHealth(healthRes.value);
      } else {
        setHealth({ status: "offline", database: { connected: false, state: "offline" } });
      }

      await runEstimate(loadStoredWorkload());
      if (active) setBootstrapped(true);
    }
    init();
    return () => {
      active = false;
    };
  }, [runEstimate]);

  const setWorkload = useCallback((updater) => {
    setWorkloadState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const applyTemplate = useCallback(
    async (templateId) => {
      const tpl = config?.trafficTemplates?.[templateId];
      if (!tpl) return null;
      const next = {
        ...workload,
        ...tpl.defaults,
        templateId: tpl.id,
        traffic: [...tpl.traffic],
        simulationTarget: "auto",
        cyclicDelay: false,
      };
      setWorkload(next);
      return runEstimate(next);
    },
    [config, workload, setWorkload, runEstimate]
  );

  const loadScenarioIntoWorkspace = useCallback(
    (scenario) => {
      if (!scenario) return;
      const next = {
        appName: scenario.appName,
        users: scenario.users,
        workloadType: scenario.workloadType,
        templateId: scenario.templateId || "custom",
        traffic: [...scenario.traffic],
        storageGB: scenario.storageGB,
        dataOutGB: scenario.dataOutGB,
        osControlRequired: scenario.workloadDetails?.osControlRequired ?? false,
        dataOnCampus: scenario.workloadDetails?.dataOnCampus ?? false,
        isPublicFacing: scenario.workloadDetails?.isPublicFacing ?? true,
        sharedBySimilarOrgs: scenario.workloadDetails?.sharedBySimilarOrgs ?? false,
        iaasTier: scenario.workloadDetails?.iaasTier || "auto",
        simulationTarget: scenario.workloadDetails?.simulationTarget || "auto",
        cyclicDelay: scenario.workloadDetails?.cyclicDelay ?? false,
      };
      setWorkload(next);
      setEstimate({
        input: next,
        recommendations: scenario.recommendations,
        costBreakdown: scenario.costBreakdown,
        elasticityResults: scenario.elasticityResults,
        breakEvenAnalysis: scenario.breakEvenAnalysis,
        generatedAt: scenario.createdAt,
      });
    },
    [setWorkload]
  );

  return (
    <WorkloadContext.Provider
      value={{
        config,
        health,
        refreshHealth,
        workload,
        setWorkload,
        estimate,
        loading,
        error,
        validationErrors,
        bootstrapped,
        runEstimate,
        applyTemplate,
        loadScenarioIntoWorkspace,
      }}
    >
      {children}
    </WorkloadContext.Provider>
  );
}

export function useWorkload() {
  const ctx = useContext(WorkloadContext);
  if (!ctx) throw new Error("useWorkload must be used within WorkloadProvider");
  return ctx;
}
