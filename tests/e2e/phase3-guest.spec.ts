import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("continues from unavailable account routes to the guest workspace", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign in", level: 1 })).toBeVisible();
  await expect(page.getByText("Account and cloud storage are unavailable", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Continue as guest" }).click();
  await expect(page.getByRole("heading", { name: "Air quality and daily choices" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start profile setup" })).toBeVisible();
  if (process.env.AIRWISE_PHASE3_SCREENSHOTS === "1") {
    await mkdir("artifacts/phase-3", { recursive: true });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "artifacts/phase-3/01-guest-dashboard.png", fullPage: true });
  }
  const session = await page.request.get("/api/account");
  expect(await session.json()).toEqual({ status: "guest" });
  expect(session.headers()["cache-control"]).toContain("no-store");
  const profile = await page.request.get("/api/profile");
  expect(profile.status()).toBe(503);
  const rejected = await page.request.post("/api/account/sign-in", {
    headers: { Origin: "https://unrelated.example.test" }, data: {},
  });
  expect(rejected.status()).toBe(403);
});
