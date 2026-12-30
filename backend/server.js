/**
 * CloudWise – ABES Cloud Cost Advisor Backend Entry Point
 * Student: Aditi Tiwari | Roll No: 2500320100075 | Problem Statement: 2
 */
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { connectDB } = require("./config/db");
const { getHealth, getConfig } = require("./controllers/healthController");
const estimateRoutes = require("./routes/estimateRoutes");
const scenarioRoutes = require("./routes/scenarioRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// CORS configuration supporting local dev + deployed Vercel frontend
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl, Postman, health monitors) or wildcard
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow Vercel preview deployments when configured via ALLOW_VERCEL_PREVIEWS=true
      if (process.env.ALLOW_VERCEL_PREVIEWS === "true" && origin.endsWith(".vercel.app")) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));

// Public metadata & health endpoints
app.get("/", (req, res) => {
  res.json({
    name: "CloudWise – ABES Cloud Cost Advisor API",
    student: "Aditi Tiwari",
    roll_no: "2500320100075",
    problem: 2,
    endpoints: [
      "GET /health",
      "GET /api/config",
      "POST /api/estimate",
      "POST /api/scenarios",
      "GET /api/scenarios",
      "GET /api/scenarios/:id",
      "DELETE /api/scenarios/:id",
      "POST /api/scenarios/compare",
    ],
  });
});

app.get("/health", getHealth);
app.get("/api/config", getConfig);

// Core API routes
app.use("/api/estimate", estimateRoutes);
app.use("/api/scenarios", scenarioRoutes);

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[CloudWise API] Running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
