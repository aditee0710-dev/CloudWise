/**
 * Centralized ABES Cloud Rate Card & Mandatory System Parameters.
 * All pricing and capacity calculations across the backend read exclusively
 * from this single configuration file. Never invent or hardcode rates elsewhere.
 *
 * Project: CloudWise – ABES Cloud Cost Advisor
 * Student: Aditi Tiwari (Roll No: 2500320100075)
 * Currency: INR (₹)
 */

const SYSTEM_PARAMETERS = Object.freeze({
  targetUtilisation: 0.7, // 70% target CPU/request utilisation
  minInstances: 1, // Always keep at least 1 instance running every hour
  scaleUpDelayHours: 1, // Newly requested instance serves traffic from next hour
  daysPerMonth: 30,
  hoursPerDay: 24,
  billingHoursPerMonth: 720, // 30 days × 24 hours
});

const RATE_CARD = Object.freeze({
  currency: "INR",
  currencySymbol: "₹",
  providerName: "ABES Cloud (Fictional Rate Card)",

  iaas: {
    tiers: {
      small: {
        id: "small",
        name: "Small VM",
        hourlyRate: 4, // ₹4/hour
        capacityRps: 100, // 100 requests/second
      },
      medium: {
        id: "medium",
        name: "Medium VM",
        hourlyRate: 8, // ₹8/hour
        capacityRps: 200, // 200 requests/second
      },
      large: {
        id: "large",
        name: "Large VM",
        hourlyRate: 16, // ₹16/hour
        capacityRps: 400, // 400 requests/second
      },
    },
    reservedDiscount: 0.4, // 40% discount when billed for all 720 hours
  },

  paas: {
    name: "App Instance",
    hourlyRate: 6, // ₹6/hour
    capacityRps: 150, // 150 requests/second
    scaleStep: 1, // Scales one instance at a time
  },

  saas: {
    name: "Managed SaaS Seat",
    monthlyPerUser: 150, // ₹150 per user per month
    unlimitedCompute: true,
  },

  onPremise: {
    serverCost: 240000, // ₹2,40,000 one-time server purchase cost
    amortizationMonths: 36, // 36 months useful life
    monthlyPowerAndMaintenance: 3000, // ₹3,000 per month per server
    capacityRps: 400, // 400 requests/second per server
  },

  storage: {
    monthlyPerGB: 2, // ₹2 per GB-month
  },

  dataTransferOut: {
    perGB: 5, // ₹5 per GB outbound
  },
});

const BILLING_ASSUMPTIONS = Object.freeze([
  "All billing months are normalized to 30 days (720 hours).",
  "Every compute option maintains a minimum of 1 instance during all 24 hours.",
  "Target utilisation is fixed at 70%; effective capacity = nominal capacity × 0.70.",
  "IaaS on-demand and PaaS repeat the supplied 24-hour workload identically for 30 days.",
  "Reserved IaaS applies a 40% discount (paying 60% of the hourly rate) for all 720 hours, sized to peak hourly required instances so there are zero SLA breaches.",
  "On-premise hardware cost (₹2,40,000) is amortized evenly over 36 months (₹6,666.67/month per server) plus ₹3,000/month power & maintenance per server.",
  "For apples-to-apples comparison, Storage (₹2/GB-month) and Data Transfer Out (₹5/GB) are added to IaaS On-Demand, Reserved IaaS, PaaS, and On-Premise. SaaS bundles compute, storage, and transfer into ₹150/user/month (standalone storage/egress values are also displayed for transparency).",
  "Elasticity simulator applies a 1-hour scale-up delay: newly requested instances only begin serving traffic in the following hour. Billing reflects running (available) instances each hour.",
  "Scale-down occurs immediately when demand drops below previous hour capacity unless cyclic mode is selected, avoiding stale excess capacity in the baseline calculation.",
]);

const WORKLOAD_TYPES = Object.freeze([
  {
    id: "custom-web",
    label: "Custom Web Application",
    description: "In-house startup web app or portal with custom business logic.",
    defaultOsControl: false,
    defaultPublicFacing: true,
  },
  {
    id: "api-backend",
    label: "REST API / Microservices",
    description: "Backend APIs serving mobile or web clients with bursty traffic.",
    defaultOsControl: false,
    defaultPublicFacing: true,
  },
  {
    id: "standard-saas",
    label: "Standard Ready-Made Software",
    description: "Standard CRM, HR, email, LMS, or office productivity software.",
    defaultOsControl: false,
    defaultPublicFacing: true,
  },
  {
    id: "campus-portal",
    label: "Campus Portal / ERP",
    description: "Academic, attendance, exams, or internal institution portal.",
    defaultOsControl: false,
    defaultPublicFacing: false,
  },
  {
    id: "legacy-enterprise",
    label: "Legacy / Kernel-Level System",
    description: "Custom OS packages, specialized drivers, or legacy VM workloads.",
    defaultOsControl: true,
    defaultPublicFacing: false,
  },
  {
    id: "batch-analytics",
    label: "Data Processing / Analytics",
    description: "Scheduled reports, ETL pipelines, or variable compute jobs.",
    defaultOsControl: false,
    defaultPublicFacing: false,
  },
  {
    id: "iot-streaming",
    label: "IoT / Real-Time Telemetry",
    description: "Continuous device streams with periodic demand spikes.",
    defaultOsControl: true,
    defaultPublicFacing: true,
  },
]);

module.exports = {
  SYSTEM_PARAMETERS,
  RATE_CARD,
  BILLING_ASSUMPTIONS,
  WORKLOAD_TYPES,
};
