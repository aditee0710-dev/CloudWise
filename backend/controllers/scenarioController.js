/**
 * Scenario persistence & comparison controllers backed strictly by MongoDB.
 * Server always recomputes calculations so stored scenarios are trustworthy.
 */
const mongoose = require("mongoose");
const Scenario = require("../models/Scenario");
const { validateWorkloadInput } = require("../services/validation");
const { computeFullEstimate } = require("./estimateController");
const { round2 } = require("../services/costCalculator");

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
}

async function saveScenario(req, res, next) {
  try {
    const validation = validateWorkloadInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: "Validation failed",
        message: "Cannot save scenario due to invalid workload inputs.",
        errors: validation.errors,
      });
    }

    const input = validation.data;
    const estimate = computeFullEstimate(input);

    const scenario = await Scenario.create({
      appName: input.appName,
      users: input.users,
      workloadType: input.workloadType,
      templateId: input.templateId,
      traffic: input.traffic,
      storageGB: input.storageGB,
      dataOutGB: input.dataOutGB,
      workloadDetails: {
        osControlRequired: input.osControlRequired,
        dataOnCampus: input.dataOnCampus,
        isPublicFacing: input.isPublicFacing,
        sharedBySimilarOrgs: input.sharedBySimilarOrgs,
        iaasTier: input.iaasTier,
        simulationTarget: input.simulationTarget,
        cyclicDelay: input.cyclicDelay,
      },
      recommendations: estimate.recommendations,
      costBreakdown: estimate.costBreakdown,
      elasticityResults: estimate.elasticityResults,
      breakEvenAnalysis: estimate.breakEvenAnalysis,
    });

    return res.status(201).json({
      message: "Scenario saved successfully.",
      shareUrl: `/scenario/${scenario._id}`,
      scenario,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllScenarios(req, res, next) {
  try {
    const scenarios = await Scenario.find()
      .sort({ createdAt: -1 })
      .select("-breakEvenAnalysis.series"); // Keep list response lightweight

    return res.status(200).json({
      count: scenarios.length,
      scenarios,
    });
  } catch (err) {
    return next(err);
  }
}

async function getScenarioById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid ID",
        message: "The provided scenario ID is not a valid MongoDB ObjectId.",
      });
    }

    const scenario = await Scenario.findById(id);
    if (!scenario) {
      return res.status(404).json({
        error: "Not Found",
        message: "No saved scenario was found for that ID.",
      });
    }

    return res.status(200).json({
      shareUrl: `/scenario/${scenario._id}`,
      scenario,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteScenario(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid ID",
        message: "The provided scenario ID is not a valid MongoDB ObjectId.",
      });
    }

    const deleted = await Scenario.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        error: "Not Found",
        message: "Scenario not found or already deleted.",
      });
    }

    return res.status(200).json({
      message: "Scenario deleted successfully.",
      deletedId: id,
    });
  } catch (err) {
    return next(err);
  }
}

async function compareScenarios(req, res, next) {
  try {
    const body = req.body || {};
    const idA = body.idA || (Array.isArray(body.scenarioIds) ? body.scenarioIds[0] : null);
    const idB = body.idB || (Array.isArray(body.scenarioIds) ? body.scenarioIds[1] : null);

    if (!idA || !idB) {
      return res.status(400).json({
        error: "Validation failed",
        message: "Provide two scenario IDs as { idA, idB } to compare.",
      });
    }
    if (!isValidObjectId(idA) || !isValidObjectId(idB)) {
      return res.status(400).json({
        error: "Invalid ID",
        message: "Both scenario IDs must be valid MongoDB ObjectIds.",
      });
    }
    if (idA === idB) {
      return res.status(400).json({
        error: "Validation failed",
        message: "Please select two different scenarios for side-by-side comparison.",
      });
    }

    const [scenarioA, scenarioB] = await Promise.all([
      Scenario.findById(idA),
      Scenario.findById(idB),
    ]);

    if (!scenarioA || !scenarioB) {
      return res.status(404).json({
        error: "Not Found",
        message: "One or both selected scenarios could not be found.",
      });
    }

    const cheapestA = scenarioA.costBreakdown?.summary?.cheapestTotalCost || 0;
    const cheapestB = scenarioB.costBreakdown?.summary?.cheapestTotalCost || 0;
    const costDelta = round2(cheapestB - cheapestA);

    const optionsComparison = (scenarioA.costBreakdown?.options || []).map((optA) => {
      const optB = (scenarioB.costBreakdown?.options || []).find((o) => o.id === optA.id);
      return {
        id: optA.id,
        name: optA.name,
        shortName: optA.shortName,
        scenarioACost: optA.totalCost,
        scenarioBCost: optB ? optB.totalCost : 0,
        differenceBMinusA: round2((optB ? optB.totalCost : 0) - optA.totalCost),
      };
    });

    const trafficComparison = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      scenarioARps: scenarioA.traffic[h] ?? 0,
      scenarioBRps: scenarioB.traffic[h] ?? 0,
    }));

    return res.status(200).json({
      scenarioA,
      scenarioB,
      comparison: {
        cheaperScenario:
          costDelta === 0
            ? "Tie"
            : costDelta > 0
            ? scenarioA.appName
            : scenarioB.appName,
        cheaperScenarioId:
          costDelta === 0 ? null : costDelta > 0 ? scenarioA._id : scenarioB._id,
        monthlyDifference: Math.abs(costDelta),
        deltaBMinusA: costDelta,
        optionsComparison,
        trafficComparison,
        metrics: {
          peakRps: {
            a: scenarioA.costBreakdown?.summary?.peakRps ?? 0,
            b: scenarioB.costBreakdown?.summary?.peakRps ?? 0,
          },
          avgRps: {
            a: scenarioA.costBreakdown?.summary?.avgRps ?? 0,
            b: scenarioB.costBreakdown?.summary?.avgRps ?? 0,
          },
          elasticitySavings: {
            a: scenarioA.elasticityResults?.summary?.savingsMonthly ?? 0,
            b: scenarioB.elasticityResults?.summary?.savingsMonthly ?? 0,
          },
          slaBreaches: {
            a: scenarioA.elasticityResults?.summary?.slaBreachCount ?? 0,
            b: scenarioB.elasticityResults?.summary?.slaBreachCount ?? 0,
          },
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  saveScenario,
  getAllScenarios,
  getScenarioById,
  deleteScenario,
  compareScenarios,
};
