/**
 * Initial fallback sample workload used only until GET /api/config loads.
 * Clearly labeled as Sample Data (College ERP) in the UI.
 */
export const DEFAULT_WORKLOAD = {
  appName: "ABES Campus ERP",
  users: 800,
  workloadType: "campus-portal",
  templateId: "college-erp",
  traffic: [
    12, 8, 6, 5, 8, 18, 45, 95, 210, 320, 290, 240,
    160, 230, 260, 220, 175, 130, 95, 70, 55, 42, 28, 16,
  ],
  storageGB: 250,
  dataOutGB: 400,
  osControlRequired: false,
  dataOnCampus: true,
  isPublicFacing: true,
  sharedBySimilarOrgs: false,
  iaasTier: "auto",
  simulationTarget: "auto",
  cyclicDelay: false,
};

export const MODEL_COLORS = {
  "iaas-ondemand": "#0F2744",
  "iaas-reserved": "#0D9488",
  paas: "#2A6B8F",
  saas: "#D97706",
  "on-premise": "#64748B",
};
