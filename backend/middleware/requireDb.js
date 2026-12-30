/**
 * Ensures MongoDB is connected before executing persistence endpoints.
 * Never fakes database operations or stores data in server memory.
 */
const { getDbStatus } = require("../config/db");

function requireDb(req, res, next) {
  const status = getDbStatus();
  if (!status.connected) {
    return res.status(503).json({
      error: "Database unavailable",
      message: status.configured
        ? "MongoDB is currently disconnected. Please verify your MONGODB_URI and Atlas network access list."
        : "MONGODB_URI is not configured on the backend server. Add your MongoDB Atlas connection string to backend/.env to save, retrieve, or compare scenarios.",
      dbState: status.state,
    });
  }
  return next();
}

module.exports = { requireDb };
