import { mkdir } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { source, type AxeResults } from "axe-core";
import { profileStorageKey } from "../../lib/profile/local-repository";

// The existing regression assertions cover a genuine unavailable state deterministically.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/air-quality?*", (route) => route.fulfill({ status: 503,
    json: { error: { code: "PROVIDER_UNAVAILABLE", message: "Provider unavailable in this scenario." } } }));
});

const screenshotDirectory = "artifacts/phase-2";
const widths = [320, 390, 768, 1024, 1440];
const routeTitles = {
  "/": "The air changes. Your day can adapt.",
  "/onboarding": "Set up your workspace",
  "/dashboard": "Air quality and daily choices",
  "/plan": "Daily plan",
  "/indoor": "Indoor guidance",
  "/alternatives": "Sustainable choices",
  "/impact": "Impact comparison",
  "/settings": "Settings & profile",
  "/assistant": "Assistant",
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function capture(page: Page, name: string, fullPage = false) {
  if (process.env.AIRWISE_CAPTURE_SCREENSHOTS !== "1") return;
  await mkdir(screenshotDirectory, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${screenshotDirectory}/${name}.png`, fullPage });
}

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
}

async function axe(page: Page, state: string) {
  await page.addScriptTag({ content: source });
  const result = await page.evaluate<AxeResults>(`axe.run({
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  })`);
  expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })), state).toEqual([]);
}

async function chooseCity(page: Page, name: string) {
  await page.getByRole("searchbox", { name: "Search supported cities" }).fill(name);
  await page.getByRole("radio", { name: new RegExp(name) }).check();
}

async function startOnboarding(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Start profile setup" }).click();
  await expect(page.getByRole("heading", { name: "Choose your city" })).toBeVisible();
}

async function skipOptionalAndFinish(page: Page, name: string) {
  await chooseCity(page, name);
  for (let step = 0; step < 5; step++) await button(page, "Continue").click();
  await button(page, "Save profile and finish").click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function addActivity(page: Page, label: string, time: string, duration: string, flexible: boolean) {
  await button(page, "Add activity").click();
  await page.getByLabel("Activity label").fill(label);
  await page.getByLabel("Activity category").selectOption(flexible ? "walking" : "school");
  await page.getByLabel("Local start time").fill(time);
  await page.getByLabel("Duration (minutes)").fill(duration);
  await page.getByLabel("Activity setting").selectOption("outdoor");
  await page.getByLabel("Schedule flexibility").selectOption(flexible ? "flexible" : "fixed");
  await page.getByRole("checkbox", { name: "Monday" }).check();
  await page.getByRole("checkbox", { name: "Wednesday" }).check();
  await button(page, "Save activity").click();
}

test("creates a profile, persists it and applies settings changes across the workspace", async ({ page, baseURL }) => {
  const otherOrigins = new Set<string>();
  const errors: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (["http:", "https:"].includes(url.protocol) && url.origin !== baseURL) otherOrigins.add(url.origin);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await startOnboarding(page);
  await button(page, "Continue").click();
  await expect(page.getByText("Select a supported city.")).toBeVisible();
  await chooseCity(page, "Delhi");
  await capture(page, "01-location", true);
  await axe(page, "location");
  await button(page, "Continue").click();
  await expect(page.getByRole("heading", { name: "Tell us about your day" })).toBeFocused();
  await page.getByLabel("Typical day").selectOption("caregiver");
  await page.getByRole("checkbox", { name: "Walking" }).check();
  await capture(page, "02-lifestyle", true);
  await axe(page, "lifestyle");
  await button(page, "Continue").click();

  await addActivity(page, "School drop-off", "07:45", "30", false);
  await addActivity(page, "Evening walk", "18:00", "35", true);
  await button(page, "Edit Evening walk").click();
  await capture(page, "03-routine-editor", true);
  await axe(page, "routine editor");
  await button(page, "Save activity").click();
  await button(page, "Continue").click();

  await page.getByLabel("Usual commute mode").selectOption("public");
  await page.getByLabel("One-way commute distance (km)").fill("6.25");
  await page.getByLabel("Commute days per week").fill("4");
  await page.getByLabel("Other transport available to you?").selectOption("no");
  await page.getByLabel("Flexibility to change transport").selectOption("some");
  await capture(page, "04-transportation", true);
  await axe(page, "transport");
  await button(page, "Continue").click();

  await page.getByLabel("Housing type").selectOption("flat");
  await page.getByLabel("Cooking method").selectOption("electric");
  await page.getByLabel("Air purifier available?").selectOption("no");
  await page.getByLabel("Ventilation options").selectOption("windows");
  await page.getByLabel("Preferred effort").selectOption("minimal");
  await page.getByLabel("Ability to change activities").selectOption("some");
  await page.getByLabel("Household budget preference").selectOption("low");
  await capture(page, "05-household", true);
  await axe(page, "household");
  await button(page, "Continue").click();

  await expect(page.getByRole("heading", { name: "Review your profile" })).toBeVisible();
  await expect(page.getByText("Household caregiver", { exact: true })).toBeVisible();
  await expect(page.getByText("6.25 km", { exact: true })).toBeVisible();
  await expect(page.getByText("School drop-off", { exact: true })).toBeVisible();
  await expect(page.getByText("Low cost", { exact: true })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), profileStorageKey)).toBeNull();
  await capture(page, "06-review", true);
  await axe(page, "review");
  await button(page, "Save profile and finish").click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Setup complete")).toBeVisible();
  await expect(page.getByText("Delhi", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Fixed activities", { exact: true })).toBeVisible();
  await expect(page.getByText("Flexible activities", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Air quality unavailable" })).toBeVisible();
  await expect(page.getByText("No forecast available")).toBeVisible();
  await expect(page.getByText(/\bAQI\s+\d+|\d+\s*µg\/m³/)).toHaveCount(0);
  await capture(page, "07-dashboard", true);
  await axe(page, "desktop dashboard");

  await page.reload();
  await expect(page.getByText("Household caregiver · Asia/Kolkata")).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Primary", exact: true });
  await navigation.getByRole("link", { name: "Daily plan" }).click();
  await expect(page.getByText("Evening walk", { exact: true })).toBeVisible();
  await expect(page.getByText("Air-quality planning unavailable", { exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "Indoor guidance" }).click();
  await expect(page.getByText("Electric or induction", { exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "Sustainable choices" }).click();
  await expect(page.getByText("Public transportation", { exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "Impact comparison" }).click();
  await expect(page.getByText("6.25 km", { exact: true })).toBeVisible();
  await expect(page.getByText("No emissions estimate", { exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "Assistant" }).click();
  await expect(page.getByText(/External Gemini processing is disabled/)).toBeVisible();

  await navigation.getByRole("link", { name: "Settings & profile" }).click();
  await expect(page.getByLabel("Typical day")).toHaveValue("caregiver");
  await capture(page, "08-settings", true);
  await axe(page, "settings");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    await noOverflow(page);
    if (width === 390) await axe(page, "mobile settings");
  }
  await chooseCity(page, "Pune");
  await page.getByLabel("Typical day").selectOption("remote");
  await page.getByLabel("Household budget preference").selectOption("free");
  await button(page, "Edit Evening walk").click();
  await page.getByLabel("Duration (minutes)").fill("40");
  await button(page, "Save activity").click();
  await button(page, "Save changes").click();
  await expect(page.getByText("Profile saved in this browser.")).toBeVisible();
  await navigation.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByText("Remote worker · Asia/Kolkata")).toBeVisible();
  await expect(page.getByText("Pune", { exact: true }).first()).toBeVisible();
  await navigation.getByRole("link", { name: "Daily plan" }).click();
  await expect(page.getByText(/18:00 · 40 min/)).toBeVisible();
  await navigation.getByRole("link", { name: "Settings & profile" }).click();
  await button(page, "Delete local profile").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Keep profile" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByLabel("Typical day")).toHaveValue("remote");
  await button(page, "Delete local profile").click();
  await dialog.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(page.getByText("Local profile deleted.")).toBeVisible();
  await navigation.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByText("Guest preview", { exact: true }).last()).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), profileStorageKey)).toBeNull();
  expect([...otherOrigins]).toEqual([]);
  expect(errors).toEqual([]);
});

test("supports keyboard city selection, mobile onboarding and the five mobile tabs", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startOnboarding(page);
  await page.reload();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByRole("searchbox").fill("Haryana");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: /Faridabad/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: /Gurugram/ })).toBeChecked();
  await capture(page, "09-mobile-onboarding", true);
  await noOverflow(page);
  await axe(page, "mobile location");
  for (let step = 0; step < 5; step++) {
    if (step === 1) await page.getByLabel("Typical day").selectOption("outdoor");
    if (step === 2) await addActivity(page, "Afternoon walk", "16:30", "25", true);
    await button(page, "Continue").click();
    await noOverflow(page);
  }
  await button(page, "Save profile and finish").click();
  await expect(page.getByText("Setup complete")).toBeVisible();
  await expect(page.getByText("Outdoor worker · Asia/Kolkata")).toBeVisible();
  await capture(page, "10-mobile-dashboard", true);
  await axe(page, "mobile dashboard");
  const navigation = page.getByRole("navigation", { name: "Primary", exact: true });
  for (const [tab, route] of [["Plan", "plan"], ["Indoor", "indoor"], ["Impact", "impact"], ["Profile", "settings"], ["Home", "dashboard"]]) {
    const link = navigation.getByRole("link", { name: tab, exact: true });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/${route}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
    const box = await link.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
});

test("keeps guest navigation available and does not overwrite damaged storage", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explore your air" }).click();
  await expect(page.getByRole("heading", { name: "Air quality and daily choices" })).toBeVisible();
  await page.evaluate((key) => localStorage.setItem(key, "{broken"), profileStorageKey);
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("damaged");
  await page.getByRole("link", { name: "Open local data settings" }).click();
  await button(page, "Delete local profile").click();
  await button(page, "Keep profile").click();
  expect(await page.evaluate((key) => localStorage.getItem(key), profileStorageKey)).toBe("{broken");
  await button(page, "Delete local profile").click();
  await button(page, "Confirm deletion").click();
  await expect(page.getByText("Local profile deleted.")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), profileStorageKey)).toBeNull();
});

test("preserves an unsaved draft when a profile changes in another tab", async ({ page, context }) => {
  await startOnboarding(page);
  await skipOptionalAndFinish(page, "Delhi");
  await page.goto("/settings");
  await page.getByLabel("Typical day").selectOption("student");
  const second = await context.newPage();
  await second.goto("/settings");
  await second.getByLabel("Typical day").selectOption("remote");
  await button(second, "Save changes").click();
  await expect(second.getByText("Profile saved in this browser.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("changed in another tab");
  await expect(page.getByLabel("Typical day")).toHaveValue("student");
  await expect(button(page, "Save changes")).toBeDisabled();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("navigation", { name: "Primary", exact: true }).getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByLabel("Typical day")).toHaveValue("student");
  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Load latest profile").click();
  await expect(page.getByLabel("Typical day")).toHaveValue("remote");
  await second.close();
});

for (const width of widths) {
  test(`renders all nine routes without overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [route, title] of Object.entries(routeTitles)) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (route === "/onboarding") await expect(page.getByRole("searchbox")).toBeVisible();
      await noOverflow(page);
    }
  });
}
