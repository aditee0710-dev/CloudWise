/**
 * Sample 24-hour workload templates (labeled clearly as SAMPLE DATA).
 * Each array contains 24 hourly requests/second (req/s) values from 00:00 to 23:00.
 */

const TRAFFIC_TEMPLATES = Object.freeze({
  "college-erp": {
    id: "college-erp",
    name: "College ERP",
    badge: "Sample Data",
    description:
      "Low overnight traffic with sharp morning login spikes (09:00–12:00) and afternoon exam/result checks.",
    defaults: {
      appName: "ABES Campus ERP",
      users: 800,
      workloadType: "campus-portal",
      storageGB: 250,
      dataOutGB: 400,
      osControlRequired: false,
      dataOnCampus: true,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      iaasTier: "auto",
    },
    traffic: [
      12, 8, 6, 5, 8, 18, 45, 95, 210, 320, 290, 240,
      160, 230, 260, 220, 175, 130, 95, 70, 55, 42, 28, 16,
    ],
  },
  "food-delivery": {
    id: "food-delivery",
    name: "Food Delivery",
    badge: "Sample Data",
    description:
      "Distinct lunch (12:00–14:00) and dinner (19:00–22:00) surges with quiet mid-afternoon and late-night hours.",
    defaults: {
      appName: "BiteSwift Delivery",
      users: 1200,
      workloadType: "api-backend",
      storageGB: 400,
      dataOutGB: 950,
      osControlRequired: false,
      dataOnCampus: false,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      iaasTier: "auto",
    },
    traffic: [
      35, 22, 14, 10, 10, 16, 30, 55, 85, 110, 145, 260,
      360, 310, 150, 115, 135, 190, 295, 410, 385, 270, 140, 72,
    ],
  },
  "e-commerce": {
    id: "e-commerce",
    name: "E-commerce",
    badge: "Sample Data",
    description:
      "Steady daytime browsing ramping into evening flash-sale traffic peak between 18:00 and 21:00.",
    defaults: {
      appName: "CampusKart Storefront",
      users: 600,
      workloadType: "custom-web",
      storageGB: 500,
      dataOutGB: 1200,
      osControlRequired: false,
      dataOnCampus: false,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      iaasTier: "auto",
    },
    traffic: [
      48, 32, 24, 18, 20, 35, 65, 115, 165, 210, 250, 285,
      270, 255, 265, 290, 330, 420, 495, 460, 390, 260, 150, 88,
    ],
  },
  custom: {
    id: "custom",
    name: "Custom Workload",
    badge: "Custom",
    description:
      "Start with a flat baseline curve and customize all 24 hourly traffic values to match your startup.",
    defaults: {
      appName: "My Startup App",
      users: 250,
      workloadType: "custom-web",
      storageGB: 100,
      dataOutGB: 300,
      osControlRequired: false,
      dataOnCampus: false,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      iaasTier: "auto",
    },
    traffic: [
      40, 40, 40, 40, 40, 40, 60, 80, 100, 120, 120, 120,
      100, 120, 120, 100, 100, 140, 160, 140, 100, 80, 60, 40,
    ],
  },
});

module.exports = { TRAFFIC_TEMPLATES };
