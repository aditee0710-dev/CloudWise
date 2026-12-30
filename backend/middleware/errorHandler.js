/**
 * Centralized Express error handler with clean HTTP status codes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

function errorHandler(err, req, res, next) {
  // Handle malformed JSON bodies from express.json()
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "Invalid JSON",
      message: "Request body contains malformed JSON.",
    });
  }

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({
      error: "Invalid ID",
      message: `Invalid identifier format for ${err.path}.`,
    });
  }

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      error: "Validation failed",
      message: "One or more fields failed validation.",
      errors,
    });
  }

  console.error("[Server Error]", err);
  return res.status(err.statusCode || 500).json({
    error: "Internal Server Error",
    message:
      process.env.NODE_ENV === "production"
        ? "An unexpected error occurred on the server."
        : err.message || "Unexpected server error.",
  });
}

module.exports = { notFoundHandler, errorHandler };
