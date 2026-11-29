import { mkdir } from "node:fs/promises";
import { test, expect, type Page, type Locator } from "@playwright/test";
import { source, type AxeResults } from "axe-core";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";
import { commute, petrol, diesel, bus } from "../fixtures/impact/scenarios";

function panel(page: Page, title: string) { return page.getByRole("heading", { name: title, exact: true }).locator("../../.."); }
function nav(page: Page, title: string) {
  return page.getByRole("navigation", { name: "Primary", exact: true }).getByRole("link", { name: title, exact: true });
}
async function capture(page: Page, name: string, locator?: Locator) {
  if (process.env.AIRWISE_PHASE7_SCREENSHOTS !== "1") return;
  await mkdir("artifacts/phase-7", { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  const path = `artifacts/phase-7/${name}.png`;
  if (locator) await locator.screenshot({ path }); else await page.screenshot({ path, fullPage: true });
}
async function axe(page: Page) {
  await page.addScriptTag({ content: source });
  const result = await page.evaluate<AxeResults>("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})");
  expect(result.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
}

test("hands off a commute and reproduces independently worked estimates as assumptions change", async ({ page }) => {
  let outage = false;
  await page.clock.setFixedTime(new Date(fixtureNow));
  await page.route("**/api/air-quality?*", (route) => outage
    ? route.fulfill({ status: 503, json: { error: { code: "PROVIDER_UNAVAILABLE", message: "Fixture outage" } } })
    : route.fulfill({ json: contextFixture() }));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("link", { name: "Start profile setup" }).click();
  await page.getByRole("searchbox", { name: "Search supported cities" }).fill("Delhi");
  await page.getByRole("radio", { name: /Delhi/ }).check();
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click(); await next.click(); await next.click();
  await page.getByLabel("Usual commute mode").selectOption("car");
  await page.getByLabel("One-way commute distance (km)").fill("10");
  await page.getByLabel("Commute days per week").fill("5");
  await page.getByLabel("Other transport available to you?").selectOption("yes");
  await page.getByLabel("Flexibility to change transport").selectOption("some");
  await next.click();
  await page.getByLabel("Household budget preference").selectOption("low");
  await next.click();
  await page.getByRole("button", { name: "Save profile and finish" }).click();
  await nav(page, "Sustainable choices").click();
  await page.getByLabel("Choose a baseline").selectOption("commute");
  await page.getByLabel("Alternative to compare").selectOption("transit");
  await page.getByRole("button", { name: "Use this comparison in Impact" }).click();
  await expect(page.getByRole("region", { name: "Selected alternative inputs" })).toBeVisible();
  await expect(page.getByText("Conditional what-if scenario", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Baseline one-way distance (km)")).toHaveValue("10");
  await expect(page.getByLabel("Alternative one-way distance (km)")).toHaveValue("");
  const calculate = page.getByRole("button", { name: "Calculate emissions" });
  await calculate.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Select a matching vehicle/)).toBeVisible();
  await capture(page, "09-missing-factor", panel(page, "Estimated emissions"));
  await page.getByLabel("Baseline emission factor").selectOption(petrol);
  await calculate.click();
  await expect(page.getByText(/Enter the number of people/)).toBeVisible();
  await page.getByLabel("Baseline people in vehicle (including driver)").fill("1");
  await page.getByLabel("Alternative emission factor").selectOption(bus);
  await page.getByLabel("Alternative one-way distance (km)").fill("12");
  await page.getByLabel("Journey type").selectOption("return");
  await expect(page.getByText("12.7 kg CO₂ per traveller", { exact: true })).toBeVisible();
  await expect(page.getByText("1.819 kg CO₂ per traveller", { exact: true }).first()).toBeVisible();
  await capture(page, "01-impact-workspace");
  await capture(page, "02-baseline-alternative-comparison", page.locator(".impact-chart"));
  await capture(page, "03-scenario-editor", panel(page, "Scenario editor"));
  await capture(page, "06-weekly-results", panel(page, "Estimated emissions"));
  await page.getByText("Methodology, assumptions and sources").click();
  await expect(page.getByRole("link", { name: /Original report/ }).first()).toBeVisible();
  await capture(page, "10-methodology-sources", page.locator(".impact-method"));
  await page.getByText("Methodology, assumptions and sources").click();
  await page.getByLabel("Journeys replaced (%)").fill("25");
  await expect(page.getByText("9.98 kg CO₂ per traveller", { exact: true })).toBeVisible();
  await capture(page, "05-partial-replacement", panel(page, "Estimated emissions"));
  await page.getByLabel("Journeys replaced (%)").fill("100");
  await page.getByLabel("Projection period").selectOption("year");
  await page.getByLabel("Active commute weeks per year").fill("48");
  await expect(page.getByText("609.6 kg CO₂ per traveller", { exact: true })).toBeVisible();
  await expect(page.getByText("87.327 kg CO₂ per traveller", { exact: true }).first()).toBeVisible();
  await page.getByText("Methodology, assumptions and sources").click();
  await capture(page, "07-annual-projection", panel(page, "Estimated emissions"));
  await page.getByText("Methodology, assumptions and sources").click();
  await page.getByLabel("Projection period").selectOption("week");
  await page.getByLabel("Alternative mode").selectOption("shared");
  await page.getByLabel("Alternative emission factor").selectOption(petrol);
  await page.getByLabel("Alternative people in vehicle (including driver)").fill("3");
  await expect(page.getByText("5.08 kg CO₂ per traveller", { exact: true }).first()).toBeVisible();
  await capture(page, "04-occupancy-comparison", page.locator(".impact-stack"));
  await page.getByLabel("Alternative emission factor").selectOption(diesel);
  await page.getByLabel("Alternative people in vehicle (including driver)").fill("1");
  await expect(page.getByText("Potential increase", { exact: true })).toBeVisible();
  await expect(page.getByText("19.2 kg CO₂ per traveller", { exact: true }).first()).toBeVisible();
  // Mobile and desktop exercise the same numerical result contract.
  await capture(page, "08-potential-increase", panel(page, "Estimated emissions"));
  await page.getByLabel("Baseline one-way distance (km)").fill("0");
  await expect(page.getByText(/Relative difference undefined/)).toBeVisible();
  await page.getByLabel("Baseline one-way distance (km)").fill("10");
  await page.getByLabel("Baseline outdoor minutes").fill("30");
  await page.getByLabel("Alternative outdoor minutes").fill("10");
  await expect(page.getByText("42.1 μg·h/m³", { exact: true })).toBeVisible();
  await capture(page, "11-fixture-regional-outdoor-proxy", panel(page, "Outdoor concentration-time proxy"));
  await axe(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) {
      await capture(page, "14-mobile-impact-workspace");
      await capture(page, "15-mobile-scenario-controls", panel(page, "Scenario editor"));
      await axe(page);
    }
  }
  await nav(page, "Dashboard").click();
  await expect(page.getByText(/Potential increase of 6.5 kg/)).toBeVisible();
  await capture(page, "13-dashboard-impact-summary");
  await nav(page, "Settings & profile").click();
  await page.getByLabel("Commute days per week").fill("4");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved in this browser.")).toBeVisible();
  await nav(page, "Impact comparison").click();
  await expect(page.getByText(/prior comparison is outdated/)).toBeVisible();
  await expect(page.getByText("No emissions estimate", { exact: true })).toBeVisible();
  outage = true;
  await page.reload();
  const current = page.getByRole("main");
  await expect(current.getByText(/Current regional PM2.5 is unavailable/).filter({ visible: true })).toBeVisible();
  await current.getByRole("combobox", { name: "Concentration source" }).selectOption("hypothetical");
  await current.getByRole("spinbutton", { name: "Hypothetical PM2.5 (μg/m³)" }).fill("60");
  await current.getByRole("spinbutton", { name: "Baseline outdoor minutes" }).fill("30");
  await current.getByRole("spinbutton", { name: "Alternative outdoor minutes" }).fill("10");
  await expect(page.getByText("30 μg·h/m³", { exact: true })).toBeVisible();
  await expect(page.getByText("10 μg·h/m³", { exact: true })).toBeVisible();
  await current.getByRole("combobox", { name: "Concentration source" }).selectOption("regional");
  await capture(page, "12-fixture-environment-unavailable", panel(page, "Outdoor concentration-time proxy"));
});

test("standalone route calculates both models and rejects client-defined factors and revisions", async ({ request, baseURL }) => {
  const data = { scenario: commute, exposure: {
    source: "hypothetical", unit: "μg/m³", concentration: 60, baselineMinutes: 30, alternativeMinutes: 10,
  } };
  const reply = await request.post("/api/impact", { headers: { origin: baseURL! }, data });
  expect(reply.status()).toBe(200);
  expect(reply.headers()["cache-control"]).toBe("private, no-store");
  const body = await reply.json();
  expect(body.emissions.baseline).toBeCloseTo(12.7, 10);
  expect(body.emissions.scenarioTotal).toBeCloseTo(1.81932, 10);
  expect(body.outdoorProxy).toMatchObject({ baseline: 30, alternative: 10, unit: "μg·h/m³" });
  expect((await request.post("/api/impact", { data })).status()).toBe(403);
  expect((await request.post("/api/impact", { headers: { origin: baseURL! },
    data: { ...data, scenario: { ...commute, factorValue: 0.2 } } })).status()).toBe(400);
});
