import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { source, type AxeResults } from "axe-core";
import { contextFixture } from "../fixtures/air-quality/provider";

const screenshots = "artifacts/phase-4";
const endpoint = "**/api/air-quality?*";

async function capture(page: Page, name: string) {
  if (process.env.AIRWISE_PHASE4_SCREENSHOTS !== "1") return;
  await mkdir(screenshots, { recursive: true });
  await page.screenshot({ path: `${screenshots}/${name}.png`, fullPage: true });
}

async function checkAxe(page: Page) {
  await page.addScriptTag({ content: source });
  const result = await page.evaluate<AxeResults>("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})");
  expect(result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }))).toEqual([]);
}

test("loads a keyboard-selected preview, plots concentrations, switches cities and labels failures", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  let stage: "live" | "stale" | "outage" = "live";
  let allowFirst!: () => void;
  const first = new Promise<void>((resolve) => { allowFirst = resolve; });
  let firstPending = true;
  await page.route(endpoint, async (route) => {
    const id = new URL(route.request().url()).searchParams.get("cityId") === "mumbai" ? "mumbai" : "delhi";
    if (firstPending) {
      firstPending = false;
      await first;
    }
    if (stage === "outage") {
      await route.fulfill({ status: 429, json: { error: { code: "PROVIDER_RATE_LIMITED", message: "Throttled", retryAfterSeconds: 60 } } });
      return;
    }
    const context = contextFixture(id, Date.now());
    await route.fulfill({ json: stage === "stale" ? { ...context, quality: {
      ...context.quality, freshness: "stale", delivery: "fallback", refreshError: "PROVIDER_UNAVAILABLE",
    } } : context });
  });
  await page.goto("/dashboard");
  const city = page.getByRole("combobox", { name: "Preview a city" });
  await city.focus();
  await page.keyboard.press("d");
  await page.keyboard.press("Enter");
  await expect(city).toHaveValue("delhi");
  await expect(page.getByText("Loading outdoor air quality for Delhi…")).toBeVisible();
  await capture(page, "07-fixture-loading");
  allowFirst();
  await expect(page.getByText("US AQI · Modeled estimate")).toBeVisible();
  await expect(page.getByText("Unhealthy", { exact: true })).toBeVisible();
  await expect(page.getByText("84.2", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open-Meteo", exact: true }).first()).toBeVisible();
  await page.getByText("View forecast values").click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("table").getByText("Unavailable").first()).toBeVisible();
  await page.getByText("View forecast values").click();
  await page.getByRole("button", { name: "PM10" }).click();
  await expect(page.getByRole("button", { name: "PM10" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Extended" }).click();
  await checkAxe(page);
  await city.selectOption("mumbai");
  await expect(page.getByText("Moderate", { exact: true })).toBeVisible();
  await expect(page.getByText("84.2", { exact: true })).toHaveCount(0);
  await expect(page.getByText("22.4", { exact: true })).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      overflow: Array.from(document.querySelectorAll<HTMLElement>("main *"))
        .filter((element) => element.getBoundingClientRect().right > innerWidth && element instanceof HTMLElement)
        .map((element) => element.className).filter(Boolean).slice(0, 8),
    }));
    expect(layout.width, `Overflowing elements: ${layout.overflow.join(", ")}`).toBeLessThanOrEqual(width);
    if (width === 390) await checkAxe(page);
  }
  stage = "stale";
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByText(/Showing the last available data/)).toBeVisible();
  await capture(page, "08-fixture-stale");
  stage = "outage";
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("limiting requests");
  await expect(page.getByText("No forecast available")).toBeVisible();
  await capture(page, "09-fixture-provider-unavailable");
  expect(await page.evaluate(() => localStorage.getItem("airwise-ai:guest-profile"))).toBeNull();
});

test("rejects unknown city and extra or duplicate query parameters before any upstream request", async ({ request }) => {
  for (const query of ["", "?cityId=unknown", "?cityId=delhi&cityId=mumbai", "?cityId=delhi&url=ignored"]) {
    const response = await request.get(`/api/air-quality${query}`);
    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_CITY" } });
  }
});
