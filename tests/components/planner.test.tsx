/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AirLocationProvider } from "@/components/dashboard/air-location";
import { DailyPlanner } from "@/components/planner/daily-planner";
import { PlanProvider } from "@/components/planner/plan-provider";
import { ProfileProvider } from "@/components/profile/profile-provider";
import { generatePlan } from "@/lib/planner/engine";
import { localDate } from "@/lib/planner/activities";
import { requestSchema } from "@/lib/planner/contract";
import { profileStorageKey } from "@/lib/profile/local-repository";
import { planStorageKey } from "@/lib/planner/repository";
import { personas, revision } from "../fixtures/planner/scenarios";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

const unavailable = { error: { code: "PROVIDER_UNAVAILABLE", message: "Unavailable in fixture" } };
function mount() {
  const profile = { ...personas.student, routine: personas.student.routine.map((item, index) => ({
    ...item, start: index === 0 ? "22:30" : "23:30",
  })) };
  localStorage.setItem(profileStorageKey, JSON.stringify({ version: 1, profile, revision }));
  const user = userEvent.setup();
  render(<ProfileProvider><AirLocationProvider><PlanProvider><DailyPlanner /></PlanProvider></AirLocationProvider></ProfileProvider>);
  return user;
}

it("shows generation and tracks a fixed commitment through an explicit completion", async () => {
  let release!: (response: Response) => void;
  const gate = new Promise<Response>((resolve) => { release = resolve; });
  vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
    if (url !== "/api/plan") return Promise.resolve(Response.json(unavailable, { status: 503 }));
    const input = requestSchema.parse(JSON.parse(String(init?.body)));
    if (input.scope !== "guest") throw new Error("Expected guest");
    const now = Date.parse(input.localDate + "T03:00:00Z");
    const tomorrow = localDate(now, input.profile.timeZone);
    expect(tomorrow).toBe(input.localDate);
    setTimeout(() => release(Response.json(generatePlan({ profile: input.profile, cityId: input.cityId, now,
      revision: input.revision, localDate: input.localDate, environment: null }))), 100);
    return gate;
  }));
  const user = mount();
  await user.click(await screen.findByRole("button", { name: "Generate plan" }));
  expect(await screen.findByText("Generating your plan…")).toBeDefined();
  const timeline = await screen.findByRole("list", { name: "Daily activity timeline" });
  expect(within(timeline).getByText("Fixed", { exact: true })).toBeDefined();
  expect(within(timeline).getByText("Flexible", { exact: true })).toBeDefined();
  const fixed = within(timeline).getAllByRole("article")[0];
  await user.click(within(fixed).getByText("Why this recommendation"));
  expect(within(fixed).getByRole("link", { name: "World Health Organization" })).toBeDefined();
  await user.click(within(fixed).getByRole("button", { name: "Accept suggestion" }));
  await user.click(within(fixed).getByRole("button", { name: "Mark completed" }));
  expect(within(fixed).getByText("Completed", { exact: true })).toBeDefined();
  expect(localStorage.getItem(planStorageKey)).toContain('"completed"');
});

it("preserves corrupt plan history until the user confirms erasure", async () => {
  localStorage.setItem(planStorageKey, "invalid");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(unavailable, { status: 503 })));
  const user = mount();
  expect((await screen.findByRole("alert")).textContent).toContain("Saved plans could not be read");
  await user.click(screen.getByRole("button", { name: "Clear saved plans" }));
  expect(localStorage.getItem(planStorageKey)).toBe("invalid");
  await user.click(screen.getByRole("button", { name: "Confirm plan deletion" }));
  expect(localStorage.getItem(planStorageKey)).toBeNull();
});
