const express = require("express");
const { requireDb } = require("../middleware/requireDb");
const {
  saveScenario,
  getAllScenarios,
  getScenarioById,
  deleteScenario,
  compareScenarios,
} = require("../controllers/scenarioController");

const router = express.Router();

// Every scenario persistence route requires a live MongoDB connection
router.use(requireDb);

// Note: /compare must be registered before /:id so Express does not treat "compare" as an ObjectId
router.post("/compare", compareScenarios);
router.post("/", saveScenario);
router.get("/", getAllScenarios);
router.get("/:id", getScenarioById);
router.delete("/:id", deleteScenario);

module.exports = router;
