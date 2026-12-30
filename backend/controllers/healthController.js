/**
 * Health check and configuration controllers.
 */
const { getGitCommitHash } = require("../config/gitCommit");
const { getDbStatus } = require("../config/db");
const {
  SYSTEM_PARAMETERS,
  RATE_CARD,
  BILLING_ASSUMPTIONS,
  WORKLOAD_TYPES,
} = require("../config/rateCard");
const { TRAFFIC_TEMPLATES } = require("../config/templates");
const { SERVICE_RULES, DEPLOYMENT_RULES } = require("../services/recommendationEngine");

function getHealth(req, res) {
  res.status(200).json({
    status: "ok",
    roll_no: "2500320100075",
    problem: 2,
    commit: getGitCommitHash(),
    student: "Aditi Tiwari",
    service: "CloudWise – ABES Cloud Cost Advisor API",
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
}

function getConfig(req, res) {
  res.status(200).json({
    systemParameters: SYSTEM_PARAMETERS,
    rateCard: RATE_CARD,
    billingAssumptions: BILLING_ASSUMPTIONS,
    workloadTypes: WORKLOAD_TYPES,
    trafficTemplates: TRAFFIC_TEMPLATES,
    rules: {
      serviceRules: SERVICE_RULES,
      deploymentRules: DEPLOYMENT_RULES,
    },
  });
}

module.exports = { getHealth, getConfig };
