import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type Locator } from "@playwright/test";
import { source, type AxeResults } from "axe-core";
import { requestSchema } from "../../lib/planner/contract";
import { generatePlan } from "../../lib/planner/engine";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";
import { planInput, revision } from "../fixtures/planner/scenarios";

async function capture(page: Page, name: string, target?: Locator) {
  if (process.env.AIRWISE_PHASE5_SCREENSHOTS !== "1") return;
  await mkdir("artifacts/phase-5", { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  const path = `artifacts/phase-5/${name}.png`;
  if (target) await target.screenshot({ path });
  else await page.screenshot({ path, fullPage: true });
}

async function axe(page: Page) {
  await page.addScriptTag({ content: source });
  const scan = await page.evaluate<AxeResults>("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})");
  expect(scan.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
}

test("onboards, generates and tracks a routine, then reviews a city mismatch and regenerates", async ({ page }) => {
  const now = fixtureNow;
  let stage: "partial" | "stale" | "outage" = "partial";
  function context(cityId: "delhi" | "mumbai") {
    const result = contextFixture(cityId, now);
    if (stage === "stale") result.quality = { ...result.quality, freshness: "stale", delivery: "fallback", refreshError: "PROVIDER_UNAVAILABLE" };
    return stage === "outage" ? null : result;
  }
  await page.clock.setFixedTime(new Date(now));
  await page.route("**/api/air-quality?*", async (route) => {
    const cityId = new URL(route.request().url()).searchParams.get("cityId") === "mumbai" ? "mumbai" : "delhi";
    const air = context(cityId);
    await route.fulfill(air ? { json: air } : { status: 503,
      json: { error: { code: "PROVIDER_UNAVAILABLE", message: "Provider unavailable in this scenario." } } });
  });
  await page.route("**/api/plan", async (route) => {
    const input = requestSchema.parse(route.request().postDataJSON());
    if (input.scope !== "guest") throw new Error("Expected a guest");
    await new Promise((resolve) => setTimeout(resolve, 180));
    await route.fulfill({ json: generatePlan({ profile: input.profile, revision: input.revision,
      cityId: input.cityId, now, localDate: input.localDate, environment: context(input.cityId === "mumbai" ? "mumbai" : "delhi") }) });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("link", { name: "Start profile setup" }).click();
  await page.getByRole("searchbox", { name: "Search supported cities" }).fill("Delhi");
  await page.getByRole("radio", { name: /Delhi/ }).check();
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByLabel("Typical day").selectOption("student");
  await next.click();
  for (const [label, start, category, flexibility] of [
    ["College lab", "10:30", "school", "fixed"], ["Evening exercise", "17:15", "exercise", "flexible"],
    ["Dinner prep", "19:00", "cooking", "flexible"],
  ]) {
    await page.getByRole("button", { name: "Add activity" }).click();
    await page.getByLabel("Activity label").fill(label);
    await page.getByLabel("Activity category").selectOption(category);
    await page.getByLabel("Local start time").fill(start);
    await page.getByLabel("Duration (minutes)").fill("30");
    await page.getByLabel("Activity setting").selectOption(category === "cooking" ? "indoor" : "outdoor");
    await page.getByLabel("Schedule flexibility").selectOption(flexibility);
    await page.getByRole("checkbox", { name: "Sunday" }).check();
    await page.getByRole("button", { name: "Save activity" }).click();
  }
  for (let i = 0; i < 3; i++) await next.click();
  await page.getByRole("button", { name: "Save profile and finish" }).click();
  await page.getByRole("link", { name: "View daily plan" }).click();
  await page.getByRole("button", { name: "Generate plan", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Generating your plan…")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Daily timeline" })).toBeVisible();
  const fixed = page.locator("article").filter({ has: page.getByRole("heading", { name: "College lab" }) });
  const exercise = page.locator("article").filter({ has: page.getByRole("heading", { name: "Evening exercise" }) });
  const cooking = page.locator("article").filter({ has: page.getByRole("heading", { name: "Dinner prep" }) });
  await expect(fixed.getByText("Original commitment preserved")).toBeVisible();
  await expect(exercise.getByText("Consider a suitable indoor version", { exact: true })).toBeVisible();
  await expect(page.getByText(/does not suggest lower-pollution hours/)).toBeVisible();
  await capture(page, "01-fixture-personalized-plan");
  await capture(page, "03-fixture-fixed-commitment", fixed);
  await capture(page, "04-fixture-flexible-adaptation", exercise);
  await capture(page, "08-fixture-limited-context", page.getByRole("heading", { name: "Environmental context" }).locator("../..").locator(".."));
  await exercise.getByText("Why this recommendation", { exact: true }).click();
  await expect(exercise.getByRole("link", { name: "World Health Organization" })).toBeVisible();
  await capture(page, "05-fixture-explanation", exercise);
  await capture(page, "06-fixture-evidence", exercise.locator(".plan-explanation"));
  await fixed.getByRole("button", { name: "Accept suggestion" }).click();
  await fixed.getByRole("button", { name: "Mark completed" }).click();
  await exercise.getByRole("button", { name: "Skip suggestion" }).click();
  await cooking.getByRole("button", { name: "Accept suggestion" }).click();
  await capture(page, "07-fixture-action-states");
  await axe(page);
  await page.reload();
  await expect(fixed.getByText("Completed", { exact: true })).toBeVisible();
  await expect(exercise.getByText("Skipped", { exact: true })).toBeVisible();
  await expect(cooking.getByText("Accepted", { exact: true })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Primary", exact: true });
  await nav.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByText("1 completed action")).toBeVisible();
  await capture(page, "02-fixture-dashboard-plan");
  await axe(page);
  await page.getByText("Preview another city").click();
  await page.getByLabel("Select preview city").selectOption("mumbai");
  await nav.getByRole("link", { name: "Daily plan" }).click();
  await expect(page.getByText("Plan needs review")).toBeVisible();
  await expect(page.getByRole("button", { name: "Regenerate plan" })).toBeDisabled();
  await capture(page, "10-fixture-review-warning");
  await page.getByRole("button", { name: "Use saved city" }).click();
  stage = "stale";
  await page.reload();
  await expect(page.getByText("Stale air data · General guidance", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Regenerate plan" }).click();
  await expect(exercise.getByText("Keep a lower-exertion option in mind", { exact: true })).toBeVisible();
  await expect(fixed.getByText("Completed", { exact: true })).toBeVisible();
  await page.getByText("Previous tracked actions").click();
  await expect(page.getByText("Consider a suitable indoor version · skipped")).toBeVisible();
  stage = "outage";
  await page.reload();
  await expect(page.getByText("Air-quality planning unavailable", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Regenerate plan" }).click();
  await expect(page.getByText("Plan needs review")).toHaveCount(0);
  await expect(cooking.getByText("Accepted", { exact: true })).toBeVisible();
  await capture(page, "09-fixture-provider-unavailable");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) {
      await capture(page, "11-fixture-mobile-timeline");
      await exercise.getByText("Why this recommendation", { exact: true }).click();
      await capture(page, "12-fixture-mobile-detail", exercise);
      await axe(page);
    }
  }
  await nav.getByRole("link", { name: "Settings & profile" }).click();
  await page.getByRole("button", { name: "Edit Evening exercise" }).click();
  await page.getByLabel("Duration (minutes)").fill("40");
  await page.getByRole("button", { name: "Save activity" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved in this browser.")).toBeVisible();
  await nav.getByRole("link", { name: "Daily plan" }).click();
  await expect(page.getByText("Your saved profile or routine changed.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Regenerate plan" }).click();
  await expect(exercise.getByText(/40 min/)).toBeVisible();
  await expect(fixed.getByText("Completed", { exact: true })).toBeVisible();
});

test("renders a meaningful empty routine and rejects untrusted planning inputs on the server", async ({ page, request, baseURL }) => {
  await page.route("**/api/air-quality?*", (route) => route.fulfill({ status: 503, json: {} }));
  const input = planInput();
  await page.addInitScript(({ revision, profile }) => localStorage.setItem("airwise-ai:guest-profile",
    JSON.stringify({ version: 1, revision, profile })), { revision, profile: {
      ...input.profile, routine: [], lifestyle: { interests: [] },
    } });
  await page.goto("/plan");
  await expect(page.getByRole("link", { name: "Add routine activities" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Generate plan" })).toBeDisabled();
  const data = { scope: "guest", cityId: input.cityId, localDate: input.localDate, revision, profile: input.profile };
  const foreign = await request.post("/api/plan", { data });
  expect(foreign.status()).toBe(403);
  const forged = await request.post("/api/plan", { headers: { origin: baseURL! }, data: { ...data, environment: input.environment } });
  expect(forged.status()).toBe(400);
  expect(forged.headers()["cache-control"]).toBe("private, no-store");
  const mismatch = await request.post("/api/plan", { headers: { origin: baseURL! }, data: { ...data, cityId: "mumbai" } });
  expect(mismatch.status()).toBe(409);
});
