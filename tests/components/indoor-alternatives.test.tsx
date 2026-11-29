/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AirLocationProvider } from "@/components/dashboard/air-location";
import { ProfileProvider } from "@/components/profile/profile-provider";
import { IntelligenceProvider } from "@/components/intelligence/provider";
import { IndoorWorkspace } from "@/components/intelligence/indoor";
import { AlternativesWorkspace } from "@/components/intelligence/alternatives";
import { SelectedImpactInputs } from "@/components/intelligence/workspace-summary";
import { indoorStorageKey } from "@/lib/indoor/repository";
import { profileStorageKey } from "@/lib/profile/local-repository";
import type { UserProfile } from "@/lib/profile/model";
import { personas, revision } from "../fixtures/planner/scenarios";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); push.mockReset(); });

function mount(profile: UserProfile, areas: React.ReactNode) {
  localStorage.setItem(profileStorageKey, JSON.stringify({ version: 1, profile, revision }));
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({}, { status: 503 })));
  render(<ProfileProvider><AirLocationProvider><IntelligenceProvider>{areas}</IntelligenceProvider></AirLocationProvider></ProfileProvider>);
  return userEvent.setup();
}

it("personalizes the household assessment, tracks completion and switches to urgent guidance", async () => {
  const user = mount({ ...personas.caregiver, budget: "free", household: { cooking: "gas", purifier: "no" } }, <IndoorWorkspace />);
  expect(await screen.findByText("Gas", { exact: true })).toBeDefined();
  expect(screen.getByText(/Indoor air quality has not been measured/)).toBeDefined();
  await user.selectOptions(screen.getByLabelText("Optional incense or candles"), "yes");
  await user.selectOptions(screen.getByLabelText("Kitchen exhaust vents outdoors"), "yes");
  await user.selectOptions(screen.getByLabelText("Equipment purchase is feasible"), "yes");
  expect(screen.getByRole("heading", { name: "Use your outdoor-vented kitchen exhaust" })).toBeDefined();
  expect(screen.queryByRole("heading", { name: /Compare room-sized/ })).toBeNull();
  const card = screen.getByRole("heading", { name: "Reduce optional incense and candle smoke" }).closest("article")!;
  await user.click(within(card).getByText("Why it applies, equipment and evidence"));
  expect(within(card).getByRole("link", { name: /WHO/ })).toBeDefined();
  await user.click(within(card).getByRole("button", { name: "Accept action" }));
  await user.click(within(card).getByRole("button", { name: "Mark completed" }));
  expect(localStorage.getItem(indoorStorageKey)).toContain('"fragrance":"completed"');
  await user.selectOptions(screen.getByLabelText("Report an immediate safety concern"), "co");
  expect(screen.getByRole("alert").textContent).toContain("112");
  expect(screen.queryByRole("heading", { name: "Priority actions" })).toBeNull();
});

it("compares reported transport, separates tradeoffs, and passes only provided inputs to Impact", async () => {
  const user = mount({ ...personas.professional, budget: "low" }, <><AlternativesWorkspace /><SelectedImpactInputs /></>);
  await screen.findByRole("heading", { name: "Compare alternatives" });
  await user.selectOptions(screen.getByLabelText("Choose a baseline"), "commute");
  await user.selectOptions(screen.getByLabelText("Alternative to compare"), "carpool");
  expect(screen.getByText("Conditional option")).toBeDefined();
  await user.click(screen.getByText("Clarify which alternatives are available"));
  await user.selectOptions(screen.getByLabelText("Shared ride available"), "yes");
  expect(screen.getByText("You reported availability")).toBeDefined();
  expect(within(screen.getByRole("table")).getByRole("rowheader", { name: "Personal exposure" })).toBeDefined();
  await user.type(screen.getByLabelText("People in the shared vehicle (optional)"), "3");
  await user.click(screen.getByRole("button", { name: "Use this comparison in Impact" }));
  expect(push).toHaveBeenCalledWith("/impact");
  const handoff = screen.getByRole("region", { name: "Selected alternative inputs" });
  expect(within(handoff).getByText("Shared transportation")).toBeDefined();
  expect(within(handoff).getByText("3", { exact: true })).toBeDefined();
});
