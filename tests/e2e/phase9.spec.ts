import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { source, type AxeResults } from "axe-core";
import { contextFixture, fixtureNow, snapshotFixture } from "../fixtures/air-quality/provider";
import { assessEnvironment, maximumAge } from "../../lib/air-quality/freshness";
import { petrol, bus } from "../fixtures/impact/scenarios";

function nav(page: Page, name: string) {
  return page.getByRole("navigation", { name: "Primary", exact: true }).getByRole("link", { name, exact: true });
}
async function shot(page: Page, name: string, fullPage = true) {
  if (process.env.AIRWISE_PHASE9_SCREENSHOTS !== "1") return;
  await mkdir("artifacts/phase-9", { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `artifacts/phase-9/${name}.png`, fullPage });
}
async function accessibility(page: Page) {
  await page.addScriptTag({ content: source });
  const result = await page.evaluate<AxeResults>("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})");
  expect(result.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
}

test("sample demo runs the real workflow and leaves the personal workspace intact", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname + request.method()));
  await page.clock.setFixedTime(new Date(fixtureNow));
  await page.route("**/api/air-quality?*", (route) => {
    const city = new URL(route.request().url()).searchParams.get("cityId");
    return route.fulfill({ json: contextFixture(city === "pune" ? city : "delhi") });
  });
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto("/");
  await shot(page, "01-landing");
  await page.getByRole("link", { name: "Start profile setup" }).click();
  const citySearch = page.getByRole("searchbox", { name: "Search supported cities" });
  await expect(citySearch).toBeVisible();
  await shot(page, "02-onboarding");
  await citySearch.fill("Pune");
  await page.getByRole("radio", { name: /Pune/ }).check();
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Save profile and finish" }).click();
  await expect(page.locator(".location-label")).toHaveText("Pune");
  const keys = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([key]) => key.startsWith("airwise"))));
  const before = await keys();
  await page.getByRole("link", { name: /AirWise AI/ }).first().click();
  await page.getByRole("button", { name: "Try the sample demo" }).click();
  await expect(page.getByRole("region", { name: "Sample demo" })).toContainText("Synthetic Delhi");
  await expect(page.locator(".location-label")).toHaveText("Delhi");
  await expect(page.getByText(/170 US AQI/).first()).toBeVisible();
  await shot(page, "03-fixture-demo-dashboard");

  await nav(page, "Daily plan").click();
  await page.getByRole("button", { name: "Generate plan", exact: true }).click();
  await expect(page.getByText("Original commitment preserved", { exact: true })).toBeVisible();
  await expect(page.getByText("Work shift", { exact: true })).toBeVisible();
  await shot(page, "04-fixture-demo-plan");

  await nav(page, "Indoor guidance").click();
  await page.getByLabel("Kitchen exhaust vents outdoors").selectOption("yes");
  await expect(page.getByRole("heading", { name: "Use your outdoor-vented kitchen exhaust" })).toBeVisible();
  await shot(page, "05-fixture-demo-indoor");

  await nav(page, "Sustainable choices").click();
  await page.getByLabel("Choose a baseline").selectOption("commute");
  await page.getByLabel("Alternative to compare").selectOption("transit");
  await expect(page.getByText("Conditional option", { exact: true })).toBeVisible();
  await shot(page, "06-fixture-demo-sustainable");
  await page.getByRole("button", { name: "Use this comparison in Impact" }).click();
  await page.getByLabel("Baseline emission factor").selectOption(petrol);
  await page.getByLabel("Baseline people in vehicle (including driver)").fill("1");
  await page.getByLabel("Alternative emission factor").selectOption(bus);
  await page.getByLabel("Alternative one-way distance (km)").fill("12");
  await page.getByLabel("Journey type").selectOption("return");
  await page.getByRole("button", { name: "Calculate emissions" }).click();
  await expect(page.locator(".impact-headline")).toContainText("10.88 kg CO₂");
  const replacement = page.getByRole("slider", { name: "Adjust replacement share" });
  await replacement.focus();
  await replacement.press("Home");
  await expect(page.getByLabel("Journeys replaced (%)")).toHaveValue("0");
  await replacement.press("End");
  await expect(page.getByLabel("Journeys replaced (%)")).toHaveValue("100");
  await expect(page.locator(".impact-headline")).toContainText("10.88 kg CO₂");
  await shot(page, "07-fixture-demo-impact");
  await page.getByText("Methodology, assumptions and sources").click();
  await expect(page.getByRole("link", { name: /Original report/ }).first()).toBeVisible();
  await shot(page, "16-fixture-impact-methodology");

  await nav(page, "Assistant").click();
  await expect(page.getByText("Rule-based assistant available", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Private Gemini demonstration" })).toHaveCount(0);
  await shot(page, "08-fixture-demo-assistant-welcome");
  const ask = page.getByRole("button", { name: /Explain my emissions estimate/ });
  await ask.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("list", { name: "Conversation messages" })).toContainText("10.88 kg CO₂");
  await expect(page.getByRole("list", { name: "Conversation messages" })).toContainText("1 occupant including the driver");
  await shot(page, "09-fixture-demo-assistant-conversation");
  await page.getByText("Evidence and sources", { exact: true }).click();
  await expect(page.getByRole("link", { name: /India GHG Program/ }).first()).toBeVisible();
  await shot(page, "10-fixture-demo-evidence");
  await accessibility(page);

  await nav(page, "Dashboard").click();
  await expect(page.getByText(/Potential reduction of 10.88 kg CO₂/)).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 830 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 780 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "11-fixture-demo-mobile-dashboard", false);
  await nav(page, "Impact").click();
  await shot(page, "13-fixture-demo-mobile-impact");
  await page.getByRole("link", { name: "Assistant", exact: true }).click();
  await page.getByRole("button", { name: "Clear conversation" }).click();
  await page.getByLabel("Your question").fill("What does PM2.5 mean?");
  await page.getByLabel("Your question").press("Enter");
  await expect(page.getByRole("heading", { name: "What PM2.5 means" })).toBeVisible();
  const composer = page.getByLabel("Your question");
  await composer.focus();
  await expect.poll(async () => {
    const field = await composer.boundingBox();
    const bottom = await page.locator(".bottom-nav").boundingBox();
    return !!field && !!bottom && field.y + field.height < bottom.y;
  }).toBe(true);
  await shot(page, "12-fixture-demo-mobile-assistant", false);
  await accessibility(page);
  expect(await keys()).toBe(before);
  expect(requests.filter((path) => /^\/api\/(profile|plan|assistant|impact)POST$/.test(path))).toEqual([]);
  await page.getByRole("button", { name: "Exit demo" }).click();
  await expect(page.getByRole("region", { name: "Sample demo" })).toHaveCount(0);
  await expect(page.locator(".location-label")).toHaveText("Pune");
  await expect(page.getByRole("list", { name: "Conversation messages" })).toHaveCount(0);
  expect(await keys()).toBe(before);
});

test("an open dashboard retires fallback data and shows an outage when the provider remains down", async ({ page }) => {
  await page.clock.install({ time: new Date(fixtureNow) });
  const fetched = fixtureNow - maximumAge + 10_000;
  const fallback = assessEnvironment(snapshotFixture("delhi", fetched), fixtureNow, fetched + 1000, "fallback", "PROVIDER_UNAVAILABLE");
  let attempts = 0;
  await page.route("**/api/air-quality?*", (route) => ++attempts === 1
    ? route.fulfill({ json: fallback })
    : route.fulfill({ status: 503, json: { error: { code: "PROVIDER_UNAVAILABLE", message: "Controlled outage" } } }));
  await page.goto("/dashboard");
  await page.getByLabel("Preview a city").selectOption("delhi");
  await expect(page.getByText(/Showing the last available data/)).toBeVisible();
  await page.clock.fastForward(11_000);
  await expect(page.getByRole("region", { name: "Outdoor air quality" }).getByRole("alert")).toContainText("Air-quality information is temporarily unavailable");
  expect(attempts).toBe(2);
  await shot(page, "14-fixture-provider-unavailable");
});

test("production responses reject framing and preserve private cache boundaries", async ({ request }) => {
  const page = await request.get("/assistant");
  expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(page.headers()["x-frame-options"]).toBe("DENY");
  expect(page.headers()["referrer-policy"]).toBe("no-referrer");
  expect(page.headers()["x-powered-by"]).toBeUndefined();
  const account = await request.get("/api/account");
  expect(account.headers()["cache-control"]).toBe("private, no-store");
});

test("the brief and Assistant explain the preview city without rebinding the saved profile", async ({ page }) => {
  await page.clock.setFixedTime(new Date(fixtureNow));
  await page.route("**/api/air-quality?*", (route) => {
    const city = new URL(route.request().url()).searchParams.get("cityId");
    return route.fulfill({ json: contextFixture(city === "pune" ? city : "delhi") });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Try the sample demo" }).click();
  await expect(page.getByText(/170 US AQI/).first()).toBeVisible();
  await page.getByText("Preview another city", { exact: true }).click();
  await page.getByLabel("Select preview city").selectOption("pune");
  await expect(page.getByRole("heading", { name: "Pune outdoor air" })).toBeVisible();
  await nav(page, "Assistant").click();
  await page.getByRole("button", { name: /Explain today’s air quality/ }).click();
  await expect(page.getByRole("list", { name: "Conversation messages" })).toContainText("65 US AQI");
  await nav(page, "Daily plan").click();
  await expect(page.getByRole("button", { name: "Generate plan", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Use saved city" }).click();
  await expect(page.locator(".location-label")).toHaveText("Delhi");
});
