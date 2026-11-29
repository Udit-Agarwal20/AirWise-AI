import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("exercises the real SDK adapter across a mocked provider transport without public access", async ({ page, request, baseURL }) => {
  const demo = { mode: "demo", topic: "pollutant" };
  const token = process.env.AIRWISE_TEST_GEMINI_TOKEN;
  if (!token) throw new Error("Use the isolated mocked Gemini configuration.");
  const origin = baseURL!;
  const denied = await request.post("/api/assistant", { headers: { origin }, data: demo });
  expect(denied.status()).toBe(403);
  expect(await denied.json()).toMatchObject({ source: "rules", provider: "unauthorized" });
  const spoofed = await request.post("/api/assistant", { headers: {
    origin, authorization: `Bearer ${token}`, "x-forwarded-for": "203.0.113.9",
  }, data: demo });
  expect(spoofed.status()).toBe(403);

  await page.goto("/assistant");
  const tools = page.getByRole("complementary", { name: "Developer tools" });
  const tokenInput = tools.getByLabel("Private demo token").filter({ visible: true });
  await expect(tools).toHaveCount(1);
  await expect(tokenInput).toHaveCount(1);
  await tokenInput.fill(token);
  await tools.getByRole("button", { name: "Generate synthetic explanation" }).click();
  await expect(tools.getByText(/Gemini quota was unavailable/)).toBeVisible();
  await expect(tools.getByText("AirWise rule-based explanation")).toBeVisible();
  await expect(tokenInput).toHaveValue("");
  if (process.env.AIRWISE_PHASE8_SCREENSHOTS === "1") {
    await mkdir("artifacts/phase-8", { recursive: true });
    await tools.getByRole("heading", { name: "Private Gemini demonstration" }).locator("../../..")
      .screenshot({ path: "artifacts/phase-8/10-mocked-provider-unavailable.png" });
  }
  await tools.getByRole("combobox", { name: "Synthetic topic" }).selectOption("limits");
  await tokenInput.fill(token);
  await tools.getByRole("button", { name: "Retry synthetic explanation" }).click();
  await expect(tools.getByText(/response did not pass verification/)).toBeVisible();
  await expect(tools.getByText("AirWise rule-based explanation")).toBeVisible();
  await tools.getByRole("combobox", { name: "Synthetic topic" }).selectOption("proxy");
  await tokenInput.fill(token);
  await tools.getByRole("button", { name: "Retry synthetic explanation" }).click();
  await expect(tools.getByText("Gemini-assisted explanation")).toBeVisible();
  await expect(tools.getByText("Synthetic demonstration", { exact: true })).toBeVisible();
  await expect(tools.getByText(/excludes indoor and in-vehicle/)).toBeVisible();
});
