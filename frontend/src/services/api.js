/**
 * Axios API client for CloudWise backend.
 * Uses VITE_API_BASE_URL in production (Render) and falls back to relative paths
 * during local dev so Vite's proxy seamlessly forwards /api and /health.
 */
import axios from "axios";

const baseURL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

export const api = axios.create({
  baseURL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.code === "ECONNABORTED") return "Request timed out. The server may be waking up—please retry.";
  if (err?.message === "Network Error") {
    return "Cannot reach the CloudWise backend API. Ensure the backend server is running on port 5000.";
  }
  return err?.message || fallback;
}

export const cloudwiseApi = {
  getHealth: () => api.get("/health").then((r) => r.data),
  getConfig: () => api.get("/api/config").then((r) => r.data),
  estimate: (payload) => api.post("/api/estimate", payload).then((r) => r.data),
  saveScenario: (payload) => api.post("/api/scenarios", payload).then((r) => r.data),
  getScenarios: () => api.get("/api/scenarios").then((r) => r.data),
  getScenarioById: (id) => api.get(`/api/scenarios/${id}`).then((r) => r.data),
  deleteScenario: (id) => api.delete(`/api/scenarios/${id}`).then((r) => r.data),
  compareScenarios: (idA, idB) =>
    api.post("/api/scenarios/compare", { idA, idB }).then((r) => r.data),
};
