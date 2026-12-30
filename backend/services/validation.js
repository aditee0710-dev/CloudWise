/**
 * Input validation helper for workload estimation and scenario creation.
 * Returns { valid: true, data } or { valid: false, errors: [...] }.
 */
const { WORKLOAD_TYPES } = require("../config/rateCard");

const VALID_WORKLOAD_IDS = WORKLOAD_TYPES.map((w) => w.id);
const VALID_IAAS_TIERS = ["auto", "small", "medium", "large"];
const VALID_SIM_TARGETS = ["auto", "small", "medium", "large", "paas"];

function parseBoolean(val, fallback = false) {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "true" || lower === "yes" || lower === "1") return true;
    if (lower === "false" || lower === "no" || lower === "0") return false;
  }
  return fallback;
}

function validateWorkloadInput(raw = {}) {
  const errors = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      errors: [{ field: "body", message: "Request body must be a valid JSON object." }],
    };
  }

  // Application name
  const appName = typeof raw.appName === "string" ? raw.appName.trim() : "";
  if (!appName) {
    errors.push({ field: "appName", message: "Application or startup name is required." });
  } else if (appName.length < 2 || appName.length > 100) {
    errors.push({
      field: "appName",
      message: "Application name must be between 2 and 100 characters.",
    });
  }

  // Users (must be positive integer >= 1)
  const users = Number(raw.users);
  if (raw.users === undefined || raw.users === null || raw.users === "") {
    errors.push({ field: "users", message: "Number of users is required." });
  } else if (!Number.isFinite(users) || !Number.isInteger(users) || users < 1) {
    errors.push({
      field: "users",
      message: "Number of users must be a whole number greater than or equal to 1.",
    });
  } else if (users > 10000000) {
    errors.push({
      field: "users",
      message: "Number of users must not exceed 10,000,000.",
    });
  }

  // Workload type
  const workloadType = typeof raw.workloadType === "string" ? raw.workloadType.trim() : "custom-web";
  if (!VALID_WORKLOAD_IDS.includes(workloadType)) {
    errors.push({
      field: "workloadType",
      message: `Workload type must be one of: ${VALID_WORKLOAD_IDS.join(", ")}.`,
    });
  }

  // Traffic curve (exactly 24 finite non-negative numbers)
  const trafficRaw = raw.traffic;
  const traffic = [];
  if (!Array.isArray(trafficRaw)) {
    errors.push({
      field: "traffic",
      message: "Traffic curve must be an array of 24 hourly requests/second values.",
    });
  } else if (trafficRaw.length !== 24) {
    errors.push({
      field: "traffic",
      message: `Traffic curve must contain exactly 24 hourly values (received ${trafficRaw.length}).`,
    });
  } else {
    trafficRaw.forEach((value, hour) => {
      if (value === "" || value === null || value === undefined || typeof value === "boolean") {
        errors.push({
          field: `traffic[${hour}]`,
          message: `Hour ${String(hour).padStart(2, "0")}:00 traffic value is missing.`,
        });
        return;
      }
      const num = Number(value);
      if (!Number.isFinite(num) || num < 0) {
        errors.push({
          field: `traffic[${hour}]`,
          message: `Hour ${String(hour).padStart(2, "0")}:00 traffic must be a non-negative number.`,
        });
      } else if (num > 1000000) {
        errors.push({
          field: `traffic[${hour}]`,
          message: `Hour ${String(hour).padStart(2, "0")}:00 traffic cannot exceed 1,000,000 req/s.`,
        });
      } else {
        traffic.push(Math.round(num * 100) / 100);
      }
    });
  }

  // Storage required in GB (>= 0)
  const storageGB = Number(raw.storageGB);
  if (raw.storageGB === undefined || raw.storageGB === null || raw.storageGB === "") {
    errors.push({ field: "storageGB", message: "Storage required (GB) is required." });
  } else if (!Number.isFinite(storageGB) || storageGB < 0) {
    errors.push({
      field: "storageGB",
      message: "Storage required (GB) must be 0 or greater.",
    });
  } else if (storageGB > 10000000) {
    errors.push({
      field: "storageGB",
      message: "Storage required (GB) cannot exceed 10,000,000 GB.",
    });
  }

  // Data transfer out in GB (>= 0)
  const dataOutGB = Number(raw.dataOutGB);
  if (raw.dataOutGB === undefined || raw.dataOutGB === null || raw.dataOutGB === "") {
    errors.push({ field: "dataOutGB", message: "Data transfer out (GB) is required." });
  } else if (!Number.isFinite(dataOutGB) || dataOutGB < 0) {
    errors.push({
      field: "dataOutGB",
      message: "Data transfer out (GB) must be 0 or greater.",
    });
  } else if (dataOutGB > 10000000) {
    errors.push({
      field: "dataOutGB",
      message: "Data transfer out (GB) cannot exceed 10,000,000 GB.",
    });
  }

  // Optional selectors
  const iaasTier = typeof raw.iaasTier === "string" ? raw.iaasTier.trim().toLowerCase() : "auto";
  if (!VALID_IAAS_TIERS.includes(iaasTier)) {
    errors.push({
      field: "iaasTier",
      message: `IaaS VM tier must be one of: ${VALID_IAAS_TIERS.join(", ")}.`,
    });
  }

  const simulationTarget =
    typeof raw.simulationTarget === "string"
      ? raw.simulationTarget.trim().toLowerCase()
      : "auto";
  if (!VALID_SIM_TARGETS.includes(simulationTarget)) {
    errors.push({
      field: "simulationTarget",
      message: `Simulation target must be one of: ${VALID_SIM_TARGETS.join(", ")}.`,
    });
  }

  // Boolean flags
  const osControlRequired = parseBoolean(raw.osControlRequired, false);
  const dataOnCampus = parseBoolean(raw.dataOnCampus, false);
  const sharedBySimilarOrgs = parseBoolean(raw.sharedBySimilarOrgs, false);
  const defaultPublic = !["campus-portal", "legacy-enterprise", "batch-analytics"].includes(
    workloadType
  );
  const isPublicFacing =
    raw.isPublicFacing === undefined
      ? defaultPublic
      : parseBoolean(raw.isPublicFacing, defaultPublic);

  const cyclicDelay = parseBoolean(raw.cyclicDelay, false);
  const templateId = typeof raw.templateId === "string" ? raw.templateId.trim() : "custom";

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      appName,
      users,
      workloadType,
      templateId,
      traffic,
      storageGB: Math.round(storageGB * 100) / 100,
      dataOutGB: Math.round(dataOutGB * 100) / 100,
      osControlRequired,
      dataOnCampus,
      isPublicFacing,
      sharedBySimilarOrgs,
      iaasTier,
      simulationTarget,
      cyclicDelay,
    },
  };
}

module.exports = { validateWorkloadInput };
