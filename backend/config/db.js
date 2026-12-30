/**
 * MongoDB connection helper using Mongoose.
 * Fails gracefully when MONGODB_URI is not set so stateless endpoints
 * (/health, /api/estimate, /api/config) remain operational while scenario
 * endpoints transparently report HTTP 503 instead of faking persistence.
 */
const mongoose = require("mongoose");

let isConnected = false;

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri || !uri.trim()) {
    console.warn(
      "[MongoDB] MONGODB_URI is not configured. Scenario persistence endpoints will return 503 until connected."
    );
    return false;
  }

  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(uri.trim(), {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`[MongoDB] Connected successfully to host: ${mongoose.connection.host}`);
    return true;
  } catch (err) {
    isConnected = false;
    console.error("[MongoDB] Connection failed:", err.message);
    return false;
  }
}

function getDbStatus() {
  const readyState = mongoose.connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const labels = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return {
    connected: readyState === 1,
    state: labels[readyState] || "unknown",
    configured: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim()),
  };
}

mongoose.connection.on("disconnected", () => {
  isConnected = false;
});
mongoose.connection.on("connected", () => {
  isConnected = true;
});

module.exports = { connectDB, getDbStatus, isConnected: () => mongoose.connection.readyState === 1 };
