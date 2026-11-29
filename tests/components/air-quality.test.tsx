// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AirQualityDashboard } from "@/components/dashboard/air-quality-dashboard";
import { AirLocationProvider } from "@/components/dashboard/air-location";
import { ProfileProvider } from "@/components/profile/profile-provider";
import { contextFixture } from "../fixtures/air-quality/provider";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function openDashboard() {
  render(<ProfileProvider><AirLocationProvider><AirQualityDashboard /></AirLocationProvider></ProfileProvider>);
  return screen.getByRole("combobox", { name: "Preview a city" });
}

it("shows verified standard, units, zero values, provenance and forecast table", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json(contextFixture("delhi", Date.now())));
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  await user.selectOptions(openDashboard(), "delhi");
  expect(await screen.findByText("US AQI · Modeled estimate")).toBeTruthy();
  expect(screen.getByText("Unhealthy", { exact: true })).toBeTruthy();
  expect(screen.getByText("0", { selector: "strong" })).toBeTruthy();
  expect(screen.getByText(/Regional model grid approximately 45 km/)).toBeTruthy();
  await user.click(screen.getByText("View forecast values"));
  expect(screen.getByRole("table")).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "PM10" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Extended" }));
  expect(screen.getByRole("button", { name: "Extended" }).getAttribute("aria-pressed")).toBe("true");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("clears the previous city and cancels a request when selection changes", async () => {
  let completeFirst!: (value: Response) => void;
  const fetch = vi.fn()
    .mockReturnValueOnce(new Promise<Response>((resolve) => { completeFirst = resolve; }))
    .mockResolvedValueOnce(Response.json(contextFixture("mumbai", Date.now())));
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  const selector = openDashboard();
  await user.selectOptions(selector, "delhi");
  await screen.findByText("Loading outdoor air quality for Delhi…");
  await user.selectOptions(selector, "mumbai");
  expect((fetch.mock.calls[0][1].signal as AbortSignal).aborted).toBe(true);
  expect(await screen.findByText("Moderate", { exact: true })).toBeTruthy();
  completeFirst(Response.json(contextFixture("delhi", Date.now())));
  await waitFor(() => expect(screen.queryByText("Unhealthy", { exact: true })).toBeNull());
});

it("can recheck after an outage and labels stale partial data delivered by fallback", async () => {
  const data = contextFixture("delhi", Date.now());
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ error: { code: "PROVIDER_UNAVAILABLE", message: "Unavailable" } }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ...data, quality: { ...data.quality, freshness: "stale", delivery: "fallback", refreshError: "PROVIDER_UNAVAILABLE" } }));
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  await user.selectOptions(openDashboard(), "delhi");
  expect((await screen.findByRole("alert")).textContent).toContain("saved routine remains accessible");
  await user.click(screen.getByRole("button", { name: "Check for updates" }));
  expect(await screen.findByText(/Showing the last available data/)).toBeTruthy();
  expect(screen.getByText(/Some readings or forecast hours are unavailable/)).toBeTruthy();
});
