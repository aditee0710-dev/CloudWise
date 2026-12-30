/**
 * Resolves the real Git commit hash at runtime without ever hardcoding a fake hash.
 * Priority: deployment env vars (Render / Vercel / custom) -> local git rev-parse.
 */
const { execSync } = require("child_process");

let cachedCommit = null;

function getGitCommitHash() {
  if (cachedCommit) return cachedCommit;

  const envCommit =
    process.env.RENDER_GIT_COMMIT ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT ||
    process.env.SOURCE_VERSION;

  if (envCommit && envCommit.trim().length > 0) {
    cachedCommit = envCommit.trim().slice(0, 7);
    return cachedCommit;
  }

  try {
    const output = execSync("git rev-parse --short HEAD", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (output) {
      cachedCommit = output;
      return cachedCommit;
    }
  } catch {
    // Git not initialized yet or binary unavailable in minimal runtime
  }

  return "unavailable";
}

module.exports = { getGitCommitHash };
