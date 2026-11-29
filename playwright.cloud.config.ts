import { defineConfig } from "@playwright/test";
import guestConfig from "./playwright.config";

const url = "http://127.0.0.1:3193";
const database = process.env.NEXT_PUBLIC_SUPABASE_URL;

if (!database || !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error("Cloud browser tests require a disposable loopback Supabase instance and its publishable key.");
}

export default defineConfig({
  ...guestConfig,
  testMatch: "**/phase3-cloud.spec.ts",
  testIgnore: [],
  workers: 1,
  timeout: 120_000,
  use: { ...guestConfig.use, baseURL: url, trace: "off" },
  webServer: {
    command: "npm run build && npm start -- --hostname 127.0.0.1 --port 3193",
    url,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_TELEMETRY_DISABLED: "1", AIRWISE_GEMINI_ENABLED: "false" },
  },
});
