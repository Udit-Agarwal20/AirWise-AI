import { mkdir } from "node:fs/promises";
import { test, expect, type Page, type Locator } from "@playwright/test";
import { source, type AxeResults } from "axe-core";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";
import { indoorStorageKey } from "../../lib/indoor/repository";

async function capture(page: Page, name: string, locator?: Locator) {
  if (process.env.AIRWISE_PHASE6_SCREENSHOTS !== "1") return;
  await mkdir("artifacts/phase-6", { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  const path = `artifacts/phase-6/${name}.png`;
  if (locator) await locator.screenshot({ path });
  else await page.screenshot({ path, fullPage: true });
}

async function axe(page: Page) {
  await page.addScriptTag({ content: source });
  const result = await page.evaluate<AxeResults>("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})");
  expect(result.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
}
function panel(page: Page, title: string) { return page.getByRole("heading", { name: title, exact: true }).locator("../../.."); }
function card(page: Page, title: string) { return page.locator("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) }); }
function nav(page: Page, title: string) {
  return page.getByRole("navigation", { name: "Primary", exact: true }).getByRole("link", { name: title, exact: true });
}

test("assesses a household, tracks an action, compares transport and carries qualitative inputs to Impact", async ({ page }) => {
  let stage: "current" | "stale" | "outage" = "current";
  await page.clock.setFixedTime(new Date(fixtureNow));
  await page.route("**/api/air-quality?*", (route) => {
    if (stage === "outage") return route.fulfill({ status: 503, json: { error: { code: "PROVIDER_UNAVAILABLE", message: "Fixture outage" } } });
    const context = contextFixture();
    if (stage === "stale") context.quality = { ...context.quality, freshness: "stale", delivery: "fallback", refreshError: "PROVIDER_UNAVAILABLE" };
    return route.fulfill({ json: context });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("link", { name: "Start profile setup" }).click();
  await page.getByRole("searchbox", { name: "Search supported cities" }).fill("Delhi");
  await page.getByRole("radio", { name: /Delhi/ }).check();
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByLabel("Typical day").selectOption("caregiver");
  await next.click();
  await next.click();
  await page.getByLabel("Usual commute mode").selectOption("car");
  await page.getByLabel("One-way commute distance (km)").fill("7.5");
  await page.getByLabel("Commute days per week").fill("3");
  await page.getByLabel("Other transport available to you?").selectOption("yes");
  await page.getByLabel("Flexibility to change transport").selectOption("some");
  await next.click();
  await page.getByLabel("Housing type").selectOption("flat");
  await page.getByLabel("Cooking method").selectOption("gas");
  await page.getByLabel("Air purifier available?").selectOption("yes");
  await page.getByLabel("Household budget preference").selectOption("low");
  await next.click();
  await page.getByRole("button", { name: "Save profile and finish" }).click();
  await nav(page, "Indoor guidance").click();
  await expect(page.getByText("Modeled outdoor estimate", { exact: true })).toBeVisible();
  await page.getByLabel("Kitchen exhaust vents outdoors").selectOption("yes");
  await page.getByLabel("Optional incense or candles").selectOption("yes");
  await page.getByLabel("Visible dampness").selectOption("yes");
  await page.getByLabel("Purifier type").selectOption("mechanical");
  await expect(page.getByRole("heading", { name: "Use your outdoor-vented kitchen exhaust" })).toBeVisible();
  await page.getByText("More applicable household actions").click();
  await expect(page.getByRole("heading", { name: "Use verified particle filtration as a supplement" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Compare room-sized/ })).toHaveCount(0);
  await capture(page, "01-fixture-personalized-indoor");
  await capture(page, "02-fixture-household-assessment", panel(page, "Household assessment"));
  await capture(page, "03-fixture-free-low-cost", panel(page, "Priority actions"));
  const gas = card(page, "Use gas cooking equipment as directed");
  await gas.getByText("Why it applies, equipment and evidence").click();
  await expect(gas.getByRole("link", { name: /WHO/ })).toBeVisible();
  await capture(page, "04-fixture-cooking", gas);
  await capture(page, "05-fixture-filtration", card(page, "Use verified particle filtration as a supplement"));
  await capture(page, "06-fixture-ventilation", panel(page, "Outdoor context"));
  await gas.getByRole("button", { name: "Accept action" }).click();
  await gas.getByRole("button", { name: "Mark completed" }).click();
  await expect(page.getByText(/1 of \d+ applicable actions completed/)).toBeVisible();
  await capture(page, "07-fixture-checklist", panel(page, "Household checklist"));
  await axe(page);
  await nav(page, "Dashboard").click();
  await expect(page.getByText(/Household assessment in progress.*1 applicable actions completed/)).toBeVisible();
  await capture(page, "12-fixture-dashboard");
  await nav(page, "Sustainable choices").click();
  await expect(page.getByText(/Walking and cycling are withheld/)).toBeVisible();
  await page.getByText("Clarify which alternatives are available").click();
  await page.getByLabel("Shared ride available").selectOption("yes");
  await page.getByLabel("Choose a baseline").selectOption("commute");
  await page.getByLabel("Alternative to compare").selectOption("carpool");
  await page.getByLabel("People in the shared vehicle (optional)").fill("3");
  await expect(page.getByText("You reported availability")).toBeVisible();
  await capture(page, "08-fixture-sustainable-choices");
  await capture(page, "09-fixture-transport-comparison", page.getByRole("table"));
  await capture(page, "10-fixture-emissions-exposure-tradeoff", panel(page, "Exposure and emissions"));
  await axe(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 920 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) { await capture(page, "14-fixture-mobile-alternatives"); await axe(page); }
  }
  await page.getByRole("button", { name: "Use this comparison in Impact" }).click();
  await expect(page.getByRole("region", { name: "Selected alternative inputs" })).toBeVisible();
  await expect(page.getByText("No emissions estimate")).toBeVisible();
  await capture(page, "11-fixture-impact-inputs");
  stage = "stale";
  await page.reload();
  await nav(page, "Indoor guidance").click();
  await expect(page.getByText("Stale outdoor data")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), indoorStorageKey)).toContain('"gas":"completed"');
  await expect(page.getByLabel("Optional incense or candles")).toHaveValue("unknown");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 920 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) { await capture(page, "13-fixture-mobile-indoor"); await axe(page); }
  }
  stage = "outage";
  await page.reload();
  const current = page.getByRole("main");
  await expect(current.getByText("Current outdoor AQI unavailable", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(gas.getByText("· Completed", { exact: true }).filter({ visible: true })).toBeVisible();
  await current.getByLabel("Report an immediate safety concern").filter({ visible: true }).selectOption("co");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("112");
  await expect(page.getByRole("heading", { name: "Priority actions" })).toHaveCount(0);
  await axe(page);
});
