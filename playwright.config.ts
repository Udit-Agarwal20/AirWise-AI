import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3192";

export default defineConfig({
  testDir: "./tests/e2e",
  testIgnore: ["**/phase3-cloud.spec.ts", "**/phase8-provider.spec.ts"],
  workers: 2,
  timeout: 60_000,
  reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL, trace: "retain-on-failure", reducedMotion: "reduce" },
  webServer: {
    command: "npm run build && npm start -- --hostname 127.0.0.1 --port 3192",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", AIRWISE_GEMINI_ENABLED: "false" },
  },
});
