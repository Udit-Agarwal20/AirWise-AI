import { localDate, shiftDate } from "../../lib/planner/activities";
import { planningProfile, requestSchema } from "../../lib/planner/contract";
import { generatePlan } from "../../lib/planner/engine";
import { storedProfileSchema } from "../../lib/profile/cloud-contract";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { source, type AxeResults } from "axe-core";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { findCity } from "../../data/cities";
import { contextFixture } from "../fixtures/air-quality/provider";

test.beforeEach(async ({ context }) => {
  await context.route("**/api/air-quality?*", (route) => {
    const city = findCity(new URL(route.request().url()).searchParams.get("cityId") ?? undefined);
    return city ? route.fulfill({ json: contextFixture(city.id, Date.now()) }) : route.abort();
  });
});

const password = "AirWise-local-test-2026";
const mailpit = process.env.AIRWISE_TEST_MAILPIT_URL || "http://127.0.0.1:54324";
async function capture(page: Page, name: string, fullPage = true) {
  if (process.env.AIRWISE_PHASE3_SCREENSHOTS !== "1") return;
  await mkdir("artifacts/phase-3", { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `artifacts/phase-3/${name}.png`, fullPage });
}

async function checkAxe(page: Page) {
  await page.addScriptTag({ content: source });
  const result = await page.evaluate<AxeResults>("axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})");
  expect(result.violations.map(({ id }) => id)).toEqual([]);
}

const listingSchema = z.object({ messages: z.array(z.object({
  ID: z.string(), To: z.array(z.object({ Address: z.string() })),
})) });
const detailSchema = z.object({ HTML: z.string() });

async function emailLink(request: APIRequestContext, email: string, type = "email") {
  let result = "";
  await expect.poll(async () => {
    const listing = await request.get(`${mailpit}/api/v1/messages`);
    if (!listing.ok()) return false;
    const item = listingSchema.parse(await listing.json()).messages.find((message) => message.To.some(({ Address }) => Address === email));
    if (!item) return false;
    const detail = await request.get(`${mailpit}/api/v1/message/${item.ID}`);
    if (!detail.ok()) return false;
    const html = detailSchema.parse(await detail.json()).HTML;
    result = html.match(/href="([^"]+\/auth\/callback#[^"]+)"/)?.[1]?.replaceAll("&amp;", "&") ?? "";
    return !!result && new URLSearchParams(new URL(result).hash.slice(1)).get("type") === type;
  }, { timeout: 20_000 }).toBe(true);
  const callback = new URL(result);
  expect(callback.origin).toBe("http://127.0.0.1:3193");
  return result;
}

async function register(page: Page) {
  const email = `phase3-${randomUUID()}@example.test`;
  await page.goto("/auth/sign-up");
  await expect(page.getByLabel("Email address")).toBeVisible();
  await capture(page, "03-registration");
  await checkAxe(page);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("New password").fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByText(/you’ll receive a link/)).toBeVisible();
  await page.goto(await emailLink(page.request, email));
  await page.getByRole("button", { name: "Confirm and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Signed in. Profile changes are saved to your account.")).toBeVisible();
  return email;
}

async function signIn(page: Page, email: string, secret = password) {
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function guestSetup(page: Page) {
  await page.goto("/onboarding");
  await page.getByRole("searchbox").fill("Delhi");
  await page.getByRole("radio", { name: /Delhi/ }).check();
  for (let step = 0; step < 5; ++step) await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Save profile and finish" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("imports on consent, edits the account across sessions and keeps account data isolated", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/auth/sign-in");
  await expect(page.getByLabel("Email address")).toBeVisible();
  await capture(page, "02-sign-in");
  await checkAxe(page);
  await page.setViewportSize({ width: 390, height: 840 });
  await capture(page, "10-mobile-auth");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await guestSetup(page);
  const email = await register(page);
  const session = await page.request.get("/api/account");
  expect(session.headers()["cache-control"]).toContain("no-store");
  const identity = z.object({ id: z.uuid() }).parse(await session.json());
  const cloud = await page.request.get("/api/profile", { headers: { "X-AirWise-Account": identity.id } });
  expect(cloud.status()).toBe(200);
  expect(await cloud.json()).toBeNull();
  await expect(page.getByRole("button", { name: "Import browser profile" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start profile setup" })).toBeVisible();
  await capture(page, "04-migration-consent");
  await page.getByRole("button", { name: "Import browser profile" }).click();
  await expect(page.getByText(/Cloud import verified/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Setup complete")).toBeVisible();
  await expect(page.getByText("US AQI · Modeled estimate")).toBeVisible();
  const householdNav = page.getByRole("navigation", { name: "Primary", exact: true });
  await householdNav.getByRole("link", { name: "Indoor guidance" }).click();
  await page.getByLabel("Optional incense or candles").selectOption("yes");
  const indoorAction = page.locator("article").filter({ has: page.getByRole("heading", { name: "Reduce optional incense and candle smoke" }) });
  await indoorAction.getByRole("button", { name: "Accept action" }).click();
  await indoorAction.getByRole("button", { name: "Mark completed" }).click();
  await expect(indoorAction.getByText("· Completed", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("airwise-ai:indoor-checklist"))).toBeNull();
  await householdNav.getByRole("link", { name: "Impact comparison" }).click();
  await page.getByLabel("Baseline mode").selectOption("car");
  await page.getByLabel("Baseline one-way distance (km)").fill("10");
  await page.getByLabel("Baseline emission factor").selectOption("in-2015-petrol-hatchback-1000");
  await page.getByLabel("Baseline people in vehicle (including driver)").fill("1");
  await page.getByLabel("Alternative mode").selectOption("remote");
  await page.getByLabel("Projection period").selectOption("journey");
  await page.getByRole("button", { name: "Calculate emissions" }).click();
  await expect(page.getByText("Potential reduction", { exact: true })).toBeVisible();
  await expect(page.getByText("Baseline estimate", { exact: true }).locator("..")).toContainText("1.27 kg CO₂ per traveller");
  await householdNav.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByText(/Potential reduction of 1.27/)).toBeVisible();
  await householdNav.getByRole("link", { name: "Assistant" }).click();
  await page.getByLabel("Your question").fill("Explain my emissions estimate");
  await page.getByRole("button", { name: "Ask AirWise" }).click();
  await expect(page.getByRole("list", { name: "Conversation messages" })).toContainText("1.27 kg CO₂");
  await householdNav.getByRole("link", { name: "Dashboard" }).click();


  await capture(page, "06-authenticated-dashboard");
  await page.setViewportSize({ width: 390, height: 840 });
  await capture(page, "11-mobile-authenticated-dashboard");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("link", { name: "Manage your profile" }).click();
  await page.getByRole("button", { name: "Add activity" }).click();
  await page.getByLabel("Activity label").fill("Cloud test walk");
  await page.getByLabel("Local start time").fill("21:00");
  await page.getByLabel("Duration (minutes)").fill("25");
  await page.getByRole("checkbox", { name: "Monday" }).check();
  await page.getByRole("button", { name: "Save activity" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved to your account.")).toBeVisible();
  await capture(page, "07-cloud-settings");
  await checkAxe(page);
  const savedForPlan = storedProfileSchema.parse(await (await page.request.get("/api/profile", {
    headers: { "x-airwise-account": identity.id },
  })).json());
  const nowForPlan = Date.now();
  const todayForPlan = localDate(nowForPlan, savedForPlan.profile.timeZone);
  const nextMonday = shiftDate(todayForPlan, ((8 - new Date(todayForPlan + "T00:00Z").getUTCDay()) % 7) || 7);
  const planRequest = { scope: "account", cityId: savedForPlan.profile.cityId, revision: savedForPlan.revision, localDate: nextMonday };
  await page.route("**/api/plan", (route) => {
    expect(requestSchema.parse(route.request().postDataJSON())).toEqual(planRequest);
    return route.fulfill({ json: generatePlan({ cityId: planRequest.cityId, revision: planRequest.revision, localDate: nextMonday, profile: planningProfile(savedForPlan.profile),
      now: nowForPlan, environment: null }) });
  });
  const nav = page.getByRole("navigation", { name: "Primary", exact: true });
  await nav.getByRole("link", { name: "Daily plan" }).click();
  await page.getByLabel("Planning date").fill(nextMonday);
  await page.getByRole("button", { name: "Generate plan" }).click();
  await expect(page.getByRole("heading", { name: "Daily timeline" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cloud test walk" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("airwise-ai:guest-plans"))).toBeNull();
  await nav.getByRole("link", { name: "Settings & profile" }).click();


  const context = await browser.newContext();
  try {
    await context.route("**/api/air-quality?*", (route) => route.fulfill({ json: contextFixture("delhi", Date.now()) }));
    const second = await context.newPage();
    await signIn(second, email);
    await second.goto("/settings");
    await expect(second.getByText("Cloud test walk")).toBeVisible();
    await second.getByLabel("Typical day").selectOption("student");
    await page.getByLabel("Typical day").selectOption("remote");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile saved to your account.")).toBeVisible();
    const save = second.getByRole("button", { name: "Save changes" });
    if (await save.isEnabled()) await save.click();
    await expect(second.getByText(/profile changed/i).first()).toBeVisible();
    await capture(second, "08-concurrent-conflict");
    await expect(second.getByLabel("Typical day")).toHaveValue("student");

    const account = await page.request.get("/api/account");
    const a = z.object({ id: z.uuid() }).parse(await account.json());
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByText("Guest mode. Profiles saved here stay in this browser.")).toBeVisible();
    await expect(page.getByText("Cloud test walk")).toHaveCount(0);
    const secondEmail = await register(page);
    await expect(page.getByRole("button", { name: "Import browser profile" })).toBeVisible();
    const direct = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } });
    expect((await direct.rpc("airwise_get_profile")).error?.code).toBe("42501");
    expect((await direct.auth.signInWithPassword({ email: secondEmail, password })).error).toBeNull();
    const independent = await direct.rpc("airwise_get_profile");
    expect(independent.error).toBeNull();
    expect(independent.data).toBeNull();
    expect((await direct.schema("airwise").from("profiles").select("owner_id")).error?.code).toBe("PGRST106");
    const wrongAccount = await page.request.get("/api/profile", { headers: { "X-AirWise-Account": a.id } });
    expect(wrongAccount.status()).toBe(401);
    const deniedPlan = await page.request.post("/api/plan", { headers: {
      origin: new URL(page.url()).origin, "x-airwise-account": a.id,
    }, data: planRequest });
    expect(deniedPlan.status()).toBe(401);
    await nav.getByRole("link", { name: "Daily plan" }).click();
    await expect(page.getByRole("heading", { name: "Daily timeline" })).toHaveCount(0);
    await expect(page.getByText("Cloud test walk")).toHaveCount(0);
    await nav.getByRole("link", { name: "Indoor guidance" }).click();
    await expect(page.getByLabel("Optional incense or candles")).toHaveValue("unknown");
    await expect(page.getByRole("heading", { name: "Reduce optional incense and candle smoke" })).toHaveCount(0);
    await expect(page.getByText(/0 of \d+ applicable actions completed/)).toBeVisible();
    await nav.getByRole("link", { name: "Impact comparison" }).click();
    await expect(page.getByText("No emissions estimate", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Baseline mode")).toHaveValue("");
    await nav.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByText(/Potential reduction of 1.27/)).toHaveCount(0);
    await nav.getByRole("link", { name: "Assistant" }).click();
    await expect(page.getByRole("list", { name: "Conversation messages" })).toHaveCount(0);
    await page.getByText("Browse supported questions", { exact: true }).click();
    await page.getByLabel("Supported question").selectOption("impact");
    await page.getByRole("button", { name: "Ask AirWise" }).click();
    await expect(page.getByRole("heading", { name: "No verified estimate to explain" })).toBeVisible();
    await nav.getByRole("link", { name: "Dashboard" }).click();


    await expect(page.getByRole("link", { name: "Start profile setup" })).toBeVisible();

    await second.reload();
    await expect(second.getByLabel("Typical day")).toHaveValue("remote");
    await second.getByRole("button", { name: "Delete cloud profile" }).click();
    await capture(second, "09-delete-cloud-profile", false);
    await second.getByRole("dialog").getByRole("button", { name: "Confirm deletion" }).click();
    await expect(second.getByText("Cloud profile deleted.")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await signIn(page, email);
    await page.getByRole("button", { name: "Import browser profile" }).click();
    await expect(page.getByText(/Cloud import verified/)).toBeVisible();
    await page.getByRole("link", { name: "Manage your profile" }).click();
    await page.getByLabel("Typical day").selectOption("professional");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile saved to your account.")).toBeVisible();
    await page.getByRole("button", { name: "Replace cloud profile" }).click();
    await capture(page, "05-cloud-replacement", false);
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.goto("/auth/forgot-password");
    await page.getByLabel("Email address").fill(email);
    await page.getByRole("button", { name: "Send recovery email" }).click();
    await expect(page.getByText(/you’ll receive a link/)).toBeVisible();
    await page.goto(await emailLink(page.request, email, "recovery"));
    await page.getByRole("button", { name: "Confirm and continue" }).click();
    await expect(page).toHaveURL(/\/auth\/reset-password$/);
    const replacementPassword = `${password}-recovered`;
    await page.getByLabel("New password", { exact: true }).fill(replacementPassword);
    await page.getByLabel("Confirm password").fill(replacementPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("Setup complete")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await signIn(page, email, replacementPassword);
    await expect(page.getByText("Setup complete")).toBeVisible();
  } finally {
    await context.close();
  }
});
