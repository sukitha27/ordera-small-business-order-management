// Build the real SPA with local endpoints. The review browser intercepts requests in memory.
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "../..");
execFileSync(process.execPath, [process.env.npm_execpath, "run", "build"], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_SUPABASE_URL: "http://127.0.0.1:3339",
    VITE_SUPABASE_PUBLISHABLE_KEY: "demo-key",
    VITE_TURNSTILE_SITE_KEY: "local-test",
  },
});
