/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AirLocationProvider } from "@/components/dashboard/air-location";
import { ProfileProvider } from "@/components/profile/profile-provider";
import { IntelligenceProvider } from "@/components/intelligence/provider";
import { ImpactProvider } from "@/components/impact/provider";
import { ImpactWorkspace } from "@/components/impact/workspace";
import { impactValue } from "@/lib/impact/presentation";
import { profileStorageKey } from "@/lib/profile/local-repository";
import { personas, revision } from "../fixtures/planner/scenarios";
import { petrol, bus } from "../fixtures/impact/scenarios";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

function mount() {
  const profile = { ...personas.professional, transport: { ...personas.professional.transport, distanceKm: 10, daysPerWeek: 5 } };
  localStorage.setItem(profileStorageKey, JSON.stringify({ version: 1, profile, revision }));
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({}, { status: 503 })));
  render(<ProfileProvider><AirLocationProvider><IntelligenceProvider><ImpactProvider><ImpactWorkspace /></ImpactProvider></IntelligenceProvider></AirLocationProvider></ProfileProvider>);
  return userEvent.setup();
}

it("prefills only known inputs and recalculates with explicit factors, dates and assumptions", async () => {
  const user = mount();
  await screen.findByText("10 km", { exact: true });
  expect((screen.getByLabelText("Baseline one-way distance (km)") as HTMLInputElement).value).toBe("10");
  expect((screen.getByLabelText("Alternative one-way distance (km)") as HTMLInputElement).value).toBe("");
  const button = screen.getByRole("button", { name: "Calculate emissions" });
  await user.click(button);
  expect(screen.getByText(/Select a matching vehicle/)).toBeDefined();
  await user.selectOptions(screen.getByLabelText("Baseline emission factor"), petrol);
  await user.type(screen.getByLabelText("Baseline people in vehicle (including driver)"), "1");
  await user.selectOptions(screen.getByLabelText("Alternative mode"), "public");
  await user.selectOptions(screen.getByLabelText("Alternative emission factor"), bus);
  await user.type(screen.getByLabelText("Alternative one-way distance (km)"), "12");
  await user.selectOptions(screen.getByLabelText("Journey type"), "return");
  expect(screen.getByText("Potential reduction", { exact: true })).toBeDefined();
  expect(screen.getByText("10.88", { exact: true })).toBeDefined();
  await user.click(screen.getByText("Methodology, assumptions and sources"));
  expect(screen.getAllByRole("link", { name: /Original report/ })).toHaveLength(2);
  expect(screen.getByText(/Detailed signed difference · 10.881/)).toBeDefined();
  await user.selectOptions(screen.getByLabelText("Projection period"), "year");
  expect(screen.getByText(/frequency or active weeks/)).toBeDefined();
  await user.type(screen.getByLabelText("Active commute weeks per year"), "48");
  expect(screen.getByText(/Per year · Direct tailpipe/)).toBeDefined();
});

it("keeps hypothetical outdoor values available during an outage and labels the outdoor-only unit", async () => {
  const user = mount();
  expect(await screen.findByText(/Current regional PM2.5 is unavailable/)).toBeDefined();
  await user.selectOptions(screen.getByLabelText("Concentration source"), "hypothetical");
  await user.type(screen.getByLabelText("Hypothetical PM2.5 (μg/m³)"), "60");
  await user.type(screen.getByLabelText("Baseline outdoor minutes"), "30");
  await user.type(screen.getByLabelText("Alternative outdoor minutes"), "10");
  expect(screen.getByText("30 μg·h/m³")).toBeDefined();
  expect(screen.getByText("10 μg·h/m³")).toBeDefined();
  expect(impactValue(0.0001)).toBe("<0.001");
  expect(screen.getByText(/Indoor and in-vehicle conditions/)).toBeDefined();
});
