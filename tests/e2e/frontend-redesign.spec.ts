import { expect, test, type Page } from "@playwright/test";
import { source } from "axe-core";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";

async function axe(page: Page) {
  await page.addScriptTag({ content: source });
  const failures = await page.evaluate("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}).then(result=>result.violations.map(({id,nodes})=>[id,nodes.map(({target})=>target)]))");
  expect(failures).toEqual([]);
}

test("persists appearance and resolves it in the document before hydration", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const appearance = page.getByLabel("Appearance", { exact: true });
  await appearance.focus();
  await appearance.press("Enter");
  const options = page.getByRole("group", { name: "Color theme" });
  await options.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("Escape");
  await expect(appearance).toBeFocused();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The air changes.");
  expect(errors.filter((message) => /hydration|did not match/i.test(message))).toEqual([]);

  await appearance.click();
  await options.getByRole("button", { name: "System" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light dark");
  await page.addInitScript(() => localStorage.setItem("airwise-ai:appearance", "dark"));
  await page.route("**/_next/static/**/*.js", (request) => request.abort());
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("exposes the decorative workflow and the forecast to keyboard users in dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date(fixtureNow));
  await page.route("**/api/air-quality?*", (request) => request.fulfill({ json: contextFixture() }));
  await page.goto("/");
  const indoor = page.getByRole("group", { name: "Explore the workflow" }).getByRole("button", { name: "Indoor choices" });
  await indoor.focus();
  await indoor.press("Enter");
  await expect(indoor).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "Open Indoor choices" })).toHaveAttribute("href", "/indoor");
  const duration = await page.locator(".workflow-signal").evaluate((node) => getComputedStyle(node).animationDuration);
  expect(Number.parseFloat(duration)).toBeLessThan(.01);
  await axe(page);
  await page.getByRole("button", { name: "Try the sample demo" }).click();
  await expect(page.getByRole("region", { name: "Sample demo" })).toBeVisible();
  const dock = page.getByRole("navigation", { name: "Primary", exact: true });
  await expect(dock.getByRole("link", { name: "Dashboard", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".aqi-instrument")).toHaveAttribute("data-band", "3");
  await expect(page.locator(".aqi-category")).toHaveText("Unhealthy");
  const slider = page.getByRole("slider", { name: "Inspect forecast time" });
  await expect(slider).toBeVisible();
  const first = await slider.getAttribute("aria-valuetext");
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).not.toHaveAttribute("aria-valuetext", first!);
  await page.getByRole("button", { name: "PM10", exact: true }).click();
  await page.getByText("View forecast values", { exact: true }).click();
  await expect(page.getByRole("table", { name: /Modeled concentrations/ })).toBeVisible();
  await page.getByLabel("About PM10", { exact: true }).click();
  await expect(page.getByText(/including the PM2.5 size range/)).toBeVisible();
  await axe(page);
  await dock.getByRole("link", { name: "Assistant", exact: true }).click();
  await page.getByRole("button", { name: /Explain today’s air quality/ }).click();
  await page.getByText("Evidence and sources", { exact: true }).click();
  await expect(page.getByRole("link", { name: "AirNow · US AQI basics" })).toBeVisible();
  await axe(page);
});

for (const width of [375, 1920]) {
  test(`all main routes fit at ${width}px, with navigation and light-theme semantics`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize({ width, height: 850 });
    for (const route of ["/", "/onboarding", "/dashboard", "/plan", "/indoor", "/alternatives", "/impact", "/assistant", "/settings"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflow, route).toBe(false);
    }
    if (width === 375) {
      await expect(page.getByRole("link", { name: "Sustainable choices", exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "Assistant", exact: true })).toBeVisible();
    }
    await axe(page);
  });
}
