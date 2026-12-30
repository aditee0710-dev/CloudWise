/**
 * Estimate controller: runs complete validation, recommendation engine,
 * monthly cost calculator, elasticity simulator, and break-even analyzer.
 */
const { validateWorkloadInput } = require("../services/validation");
const { buildRecommendations } = require("../services/recommendationEngine");
const { calculateMonthlyCosts } = require("../services/costCalculator");
const { runElasticitySimulation } = require("../services/elasticitySimulator");
const { calculateBreakEven } = require("../services/breakEvenAnalyzer");

function computeFullEstimate(validatedInput) {
  const recommendations = buildRecommendations(validatedInput);
  const costBreakdown = calculateMonthlyCosts(validatedInput);
  const elasticityResults = runElasticitySimulation(
    validatedInput,
    costBreakdown,
    recommendations
  );
  const breakEvenAnalysis = calculateBreakEven(costBreakdown, 48);

  return {
    input: validatedInput,
    recommendations,
    costBreakdown,
    elasticityResults,
    breakEvenAnalysis,
    generatedAt: new Date().toISOString(),
  };
}

function createEstimate(req, res, next) {
  try {
    const validation = validateWorkloadInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: "Validation failed",
        message: "Please fix the highlighted workload input errors and try again.",
        errors: validation.errors,
      });
    }

    const result = computeFullEstimate(validation.data);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { createEstimate, computeFullEstimate };
