/**
 * Deterministic Cloud Service Model & Deployment Model Recommendation Engine.
 * Every rule matches the "How We Decide" page transparently so students and
 * reviewers can trace any recommendation back to exact rule IDs.
 */

const SERVICE_RULES = [
  {
    id: "S1",
    model: "IaaS",
    priority: 1,
    condition: "OS-level control required = Yes",
    explanation:
      "You need full control over the operating system, kernel parameters, custom runtime packages, firewall rules, or legacy VM software.",
  },
  {
    id: "S2",
    model: "SaaS",
    priority: 2,
    condition: "OS-level control = No AND Workload type = Standard Ready-Made Software",
    explanation:
      "Standard business software (CRM, HR, email, LMS, office suite) works best as a managed per-user subscription with zero infrastructure overhead.",
  },
  {
    id: "S3",
    model: "PaaS",
    priority: 3,
    condition: "OS-level control = No AND Workload type = Custom Application",
    explanation:
      "Custom web apps, APIs, portals, and analytics workloads without OS-level dependencies deploy fastest on managed PaaS app instances.",
  },
];

const DEPLOYMENT_RULES = [
  {
    id: "D1",
    model: "Community",
    priority: 1,
    condition: "Workload shared by similar organizations = Yes",
    explanation:
      "Multiple colleges, startups, or partner institutions share compliance requirements and can split infrastructure costs on a Community Cloud.",
  },
  {
    id: "D2",
    model: "Hybrid",
    priority: 2,
    condition: "Data must stay on campus = Yes AND Public-facing workload = Yes",
    explanation:
      "Sensitive records remain secured on local campus servers while internet-facing user portals and burst traffic scale out to Public Cloud.",
  },
  {
    id: "D3",
    model: "Private",
    priority: 3,
    condition: "Data must stay on campus = Yes AND Public-facing workload = No",
    explanation:
      "Strictly internal, sensitive campus workloads demand isolated Private Cloud infrastructure with physical data residency.",
  },
  {
    id: "D4",
    model: "Public",
    priority: 4,
    condition: "Data on campus = No AND Shared by similar orgs = No",
    explanation:
      "Standard internet-facing startup workloads gain the lowest upfront cost, rapid scaling, and global reach on a multi-tenant Public Cloud.",
  },
];

function buildRecommendations(input) {
  const {
    workloadType,
    osControlRequired,
    dataOnCampus,
    isPublicFacing,
    sharedBySimilarOrgs,
    users,
  } = input;

  // --- Service Model Decision ---
  let serviceModel;
  let serviceRule;
  let serviceReasons = [];
  let serviceAlternatives = [];

  if (osControlRequired) {
    serviceModel = "IaaS";
    serviceRule = SERVICE_RULES[0];
    serviceReasons = [
      "OS-level administrative control (root/SSH, custom kernel, drivers, or specialized OS packages) was explicitly requested.",
      "Virtual machines give full stack flexibility from the OS layer upwards while still using ABES Cloud billing elasticity.",
      "Supports both on-demand autoscaling and 40%-discounted reserved capacity for predictable base loads.",
    ];
    serviceAlternatives = [
      {
        model: "PaaS",
        whyNotSelected:
          "PaaS abstracts away the underlying operating system and blocks root/kernel-level customizations required by this workload.",
      },
      {
        model: "SaaS",
        whyNotSelected:
          "SaaS delivers pre-built vendor-managed applications with no access to OS configuration or custom runtime binaries.",
      },
    ];
  } else if (workloadType === "standard-saas") {
    serviceModel = "SaaS";
    serviceRule = SERVICE_RULES[1];
    serviceReasons = [
      "The selected workload is standard ready-made software rather than a custom-engineered application.",
      "No OS-level control is required, so managing servers or runtimes adds unnecessary operational overhead.",
      `Per-user subscription pricing (₹150/user/month for ${users} user${users === 1 ? "" : "s"}) includes unlimited compute and rapid onboarding.`,
    ];
    serviceAlternatives = [
      {
        model: "IaaS",
        whyNotSelected:
          "Running standard off-the-shelf software on raw VMs forces your team to patch operating systems, scale servers, and maintain backups manually.",
      },
      {
        model: "PaaS",
        whyNotSelected:
          "PaaS is designed for deploying custom code; you do not need to host or maintain application instances for a ready-made SaaS product.",
      },
    ];
  } else {
    serviceModel = "PaaS";
    serviceRule = SERVICE_RULES[2];
    serviceReasons = [
      "This is a custom application workload without requiring OS-level or kernel-level customization.",
      "PaaS handles OS patching, load balancing, and instance runtime provisioning automatically so your startup focuses purely on code.",
      "Scales smoothly one app instance (150 req/s nominal, 105 req/s effective at 70% utilisation) at a time.",
    ];
    serviceAlternatives = [
      {
        model: "IaaS",
        whyNotSelected:
          "IaaS adds DevOps burden (OS patching, SSH hardening, runtime upgrades) that is unnecessary when OS-level control is set to No.",
      },
      {
        model: "SaaS",
        whyNotSelected:
          "Custom startup software cannot be replaced directly by generic ready-made SaaS products without sacrificing unique business logic.",
      },
    ];
  }

  // --- Deployment Model Decision ---
  let deploymentModel;
  let deploymentRule;
  let deploymentReasons = [];
  let deploymentAlternatives = [];

  if (sharedBySimilarOrgs) {
    deploymentModel = "Community";
    deploymentRule = DEPLOYMENT_RULES[0];
    deploymentReasons = [
      "You indicated that the workload is shared by multiple similar organizations (e.g., peer colleges, EdTech consortia, or startup clusters).",
      "Community Cloud pools infrastructure costs while enforcing shared security, compliance, and academic/industry governance policies.",
    ];
    deploymentAlternatives = [
      {
        model: "Public",
        whyNotSelected:
          "Public Cloud is multi-tenant across unrelated customers and lacks dedicated community-governed policies shared by peer organizations.",
      },
      {
        model: "Private",
        whyNotSelected:
          "Building an isolated single-organization Private Cloud duplicates hardware cost when peer organizations can safely share the platform.",
      },
      {
        model: "Hybrid",
        whyNotSelected:
          "Hybrid focuses on bridging one organization's campus center with public cloud rather than multi-institution shared governance.",
      },
    ];
  } else if (dataOnCampus && isPublicFacing) {
    deploymentModel = "Hybrid";
    deploymentRule = DEPLOYMENT_RULES[1];
    deploymentReasons = [
      "Sensitive data must remain on campus, ruling out a pure Public Cloud deployment for the database/core layer.",
      "At the same time, the application serves public internet-facing users who benefit from elastic Public Cloud web/API scaling.",
      "Hybrid Cloud keeps core records inside the campus boundary while routing external user traffic through scalable cloud frontends.",
    ];
    deploymentAlternatives = [
      {
        model: "Public",
        whyNotSelected:
          "Pure Public Cloud violates the mandatory requirement to keep sensitive data stored on campus.",
      },
      {
        model: "Private",
        whyNotSelected:
          "A purely Private Cloud struggles to absorb unpredictable public internet traffic bursts and exposes campus servers directly to the web.",
      },
      {
        model: "Community",
        whyNotSelected:
          "This workload is not flagged as shared infrastructure across peer organizations.",
      },
    ];
  } else if (dataOnCampus && !isPublicFacing) {
    deploymentModel = "Private";
    deploymentRule = DEPLOYMENT_RULES[2];
    deploymentReasons = [
      "Sensitive data must remain exclusively on campus premises for privacy, regulatory, or institutional policy compliance.",
      "Because the workload is internal (not public-facing), an isolated campus Private Cloud provides strong security without public egress exposure.",
    ];
    deploymentAlternatives = [
      {
        model: "Public",
        whyNotSelected:
          "Public Cloud stores data off-campus on shared provider hardware, violating the campus data residency requirement.",
      },
      {
        model: "Hybrid",
        whyNotSelected:
          "No public-facing elastic frontend is required here, so extending into Public Cloud adds networking complexity without clear benefit.",
      },
      {
        model: "Community",
        whyNotSelected:
          "The workload is exclusive to your organization and not shared with similar institutions.",
      },
    ];
  } else {
    deploymentModel = "Public";
    deploymentRule = DEPLOYMENT_RULES[3];
    deploymentReasons = [
      "No campus-only data residency constraint was selected, and the workload is not shared with similar organizations.",
      "Public Cloud offers zero upfront hardware investment, fast elastic scaling, and pay-as-you-go billing tailored for agile startups.",
    ];
    deploymentAlternatives = [
      {
        model: "Private",
        whyNotSelected:
          "Dedicated Private Cloud requires heavy upfront capital expense (₹2,40,000 per server) and ongoing maintenance without a residency mandate.",
      },
      {
        model: "Hybrid",
        whyNotSelected:
          "There is no campus-locked data source that needs bridging to the cloud, so Hybrid introduces unnecessary architecture overhead.",
      },
      {
        model: "Community",
        whyNotSelected:
          "The workload is not flagged as shared infrastructure across peer organizations.",
      },
    ];
  }

  return {
    serviceModel: {
      recommended: serviceModel,
      ruleId: serviceRule.id,
      ruleCondition: serviceRule.condition,
      summary: serviceRule.explanation,
      reasons: serviceReasons,
      alternativesNotSelected: serviceAlternatives,
    },
    deploymentModel: {
      recommended: deploymentModel,
      ruleId: deploymentRule.id,
      ruleCondition: deploymentRule.condition,
      summary: deploymentRule.explanation,
      reasons: deploymentReasons,
      alternativesNotSelected: deploymentAlternatives,
    },
    triggeredRules: [serviceRule.id, deploymentRule.id],
    decisionInputs: {
      workloadType,
      osControlRequired,
      dataOnCampus,
      isPublicFacing,
      sharedBySimilarOrgs,
    },
  };
}

module.exports = {
  SERVICE_RULES,
  DEPLOYMENT_RULES,
  buildRecommendations,
};
