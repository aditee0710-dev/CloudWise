/**
 * Mongoose Scenario model persisting full workload inputs, recommendations,
 * cost breakdown, elasticity simulation, break-even analysis, and metadata.
 */
const mongoose = require("mongoose");

const ScenarioSchema = new mongoose.Schema(
  {
    appName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    users: {
      type: Number,
      required: true,
      min: 1,
    },
    workloadType: {
      type: String,
      required: true,
    },
    templateId: {
      type: String,
      default: "custom",
    },
    traffic: {
      type: [Number],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 24,
        message: "Traffic curve must contain exactly 24 hourly values.",
      },
    },
    storageGB: {
      type: Number,
      required: true,
      min: 0,
    },
    dataOutGB: {
      type: Number,
      required: true,
      min: 0,
    },
    workloadDetails: {
      osControlRequired: { type: Boolean, default: false },
      dataOnCampus: { type: Boolean, default: false },
      isPublicFacing: { type: Boolean, default: true },
      sharedBySimilarOrgs: { type: Boolean, default: false },
      iaasTier: { type: String, default: "auto" },
      simulationTarget: { type: String, default: "auto" },
      cyclicDelay: { type: Boolean, default: false },
    },
    recommendations: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    costBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    elasticityResults: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    breakEvenAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ScenarioSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Scenario", ScenarioSchema);
