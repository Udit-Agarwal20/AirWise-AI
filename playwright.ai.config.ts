import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const demoToken = process.env.AIRWISE_TEST_GEMINI_TOKEN ??= randomBytes(32).toString("hex");
const baseURL = "http://127.0.0.1:3196";
export default defineConfig({
  testDir: "./tests/e2e", testMatch: "**/phase8-provider.spec.ts",
  workers: 1, timeout: 45_000, reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL, reducedMotion: "reduce", trace: "off" },
  webServer: {
    command: "npm run build && node --require ./tests/fixtures/ai/mock-gemini.cjs ./node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3196",
    timeout: 120_000, url: baseURL, reuseExistingServer: false,
    env: { NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      AIRWISE_GEMINI_ENABLED: "true", GEMINI_API_KEY: `fixture-${randomBytes(24).toString("hex")}`, GEMINI_MODEL: "gemini-3.5-flash-lite",
      AIRWISE_GEMINI_DEMO_TOKEN: demoToken },
  },
});
