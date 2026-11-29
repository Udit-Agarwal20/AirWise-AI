// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Onboarding } from "@/components/profile/onboarding";
import { ProfileProvider } from "@/components/profile/profile-provider";
import { Settings } from "@/components/profile/settings";
import { DashboardProfile } from "@/components/profile/workspace-details";
import { LocalProfileRepository, profileStorageKey } from "@/lib/profile/local-repository";
import { ProfileService } from "@/lib/profile/service";
import { memoryStorage, profile } from "../profile-fixtures";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
}
afterEach(() => { cleanup(); replace.mockClear(); });

function localProfile(storage = memoryStorage()) {
  const repository = new LocalProfileRepository(() => storage);
  return { repository, storage, service: new ProfileService(repository) };
}

const button = (name: string) => screen.getByRole("button", { name });
const select = (name: string) => screen.getByRole<HTMLSelectElement>("combobox", { name });
const textInput = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const setup = (service: ProfileService, node = <Onboarding />) =>
  render(<ProfileProvider service={service}>{node}</ProfileProvider>);

async function chooseDelhi(user: ReturnType<typeof userEvent.setup>) {
  const search = await screen.findByRole("searchbox", { name: "Search supported cities" });
  await user.type(search, "Delhi");
  await user.click(screen.getByRole("radio", { name: /Delhi/ }));
  await user.click(button("Continue"));
}

describe("onboarding", () => {
  it("filters cities, requires a city and preserves answers while navigating", async () => {
    const user = userEvent.setup();
    setup(localProfile().service);
    const search = await screen.findByRole("searchbox");
    await user.click(button("Continue"));
    expect(screen.getByText("Select a supported city.")).toBeTruthy();
    await user.type(search, "Ocean");
    expect(screen.getByText(/No supported cities match/)).toBeTruthy();
    await user.clear(search);
    await chooseDelhi(user);
    expect(document.activeElement?.textContent).toBe("Tell us about your day");
    await user.selectOptions(select("Typical day"), "caregiver");
    await user.click(screen.getByRole("checkbox", { name: "Walking" }));
    await user.click(button("Back"));
    expect(screen.getByText("Delhi", { selector: ".current-city strong" })).toBeTruthy();
    await user.click(button("Continue"));
    expect(select("Typical day").value).toBe("caregiver");
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Walking" }).checked).toBe(true);
  });

  it("adds, validates, edits and removes activities, including editable examples", async () => {
    const user = userEvent.setup();
    setup(localProfile().service);
    await chooseDelhi(user);
    await user.click(button("Continue"));
    await user.click(button("Add activity"));
    await user.click(button("Continue"));
    expect(screen.getByRole("alert").textContent).toContain("Save or cancel");
    await user.click(button("Save activity"));
    expect(screen.getByText("Select at least one day.")).toBeTruthy();
    await user.type(textInput("Activity label"), "Walk");
    fireEvent.change(screen.getByLabelText("Local start time"), { target: { value: "21:15" } });
    await user.type(textInput("Duration (minutes)"), "20");
    await user.click(screen.getByRole("checkbox", { name: "Sunday" }));
    await user.selectOptions(select("Schedule flexibility"), "flexible");
    await user.click(button("Save activity"));
    expect(screen.getByText(/21:15 · 20 min · Sun · Indoor · Flexible/)).toBeTruthy();
    await user.click(button("Edit Walk"));
    await user.clear(textInput("Activity label"));
    await user.type(textInput("Activity label"), "Night walk");
    await user.click(button("Save activity"));
    await user.click(button("Remove Night walk"));
    expect(screen.getByText(/No activities added/)).toBeTruthy();
    await user.click(button("Evening walk"));
    expect(textInput("Activity label").value).toBe("Evening walk");
    await user.click(button("Cancel activity"));
    expect(screen.getByText(/No activities added/)).toBeTruthy();
  });

  it("validates conditional travel inputs, allows skipping through review and saves only on finish", async () => {
    const user = userEvent.setup();
    const { service, repository } = localProfile();
    setup(service);
    await chooseDelhi(user);
    await user.click(button("Continue"));
    await user.click(button("Continue"));
    expect(screen.queryByLabelText("One-way commute distance (km)")).toBeNull();
    await user.selectOptions(select("Usual commute mode"), "public");
    await user.type(textInput("One-way commute distance (km)"), "-5");
    await user.click(button("Continue"));
    expect(screen.getByText("Distance must be zero or more.")).toBeTruthy();
    await user.selectOptions(select("Usual commute mode"), "none");
    expect(screen.queryByLabelText("One-way commute distance (km)")).toBeNull();
    await user.selectOptions(select("Usual commute mode"), "public");
    expect(textInput("One-way commute distance (km)").value).toBe("-5");
    await user.selectOptions(select("Usual commute mode"), "none");
    await user.click(button("Continue"));
    await user.click(button("Continue"));
    expect(screen.getByRole("heading", { name: "Review your profile" })).toBeTruthy();
    expect(screen.getByText("I do not commute")).toBeTruthy();
    expect(await repository.getProfile()).toBeNull();
    await user.click(button("Edit lifestyle"));
    await user.selectOptions(select("Typical day"), "student");
    await user.click(button("Back to review"));
    expect(screen.getByText("Student")).toBeTruthy();
    await user.click(button("Save profile and finish"));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect((await repository.getProfile())?.profile).toMatchObject({ cityId: "delhi", routine: [], transport: { mode: "none" } });
  });

  it("retains draft details and reports write failure honestly", async () => {
    const user = userEvent.setup();
    const storage = { ...memoryStorage(), setItem() { throw new Error("Quota"); } };
    setup(localProfile(storage).service);
    await chooseDelhi(user);
    for (let step = 0; step < 4; step++) await user.click(button("Continue"));
    await user.click(button("Save profile and finish"));
    expect((await screen.findByRole("alert")).textContent).toContain("could not save");
    expect(screen.getByText("Delhi")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
    expect(storage.getItem(profileStorageKey)).toBeNull();
  });
});

describe("settings", () => {
  it("edits and cancels changes, reflects a saved update and confirms destructive deletion", async () => {
    const user = userEvent.setup();
    const { service, repository } = localProfile();
    await repository.saveProfile(profile, null);
    setup(service, <><Settings /><DashboardProfile /></>);
    await user.selectOptions(await screen.findByRole("combobox", { name: "Typical day" }), "student");
    await user.click(button("Cancel edits"));
    expect(select("Typical day").value).toBe("caregiver");
    await user.selectOptions(select("Typical day"), "remote");
    await user.click(button("Save changes"));
    expect(await screen.findByText("Profile saved in this browser.")).toBeTruthy();
    expect(screen.getByText(/Remote worker · Asia/)).toBeTruthy();
    await user.click(button("Delete local profile"));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Keep profile" }));
    expect((await repository.getProfile())?.profile.lifestyle.role).toBe("remote");
    await user.click(button("Delete local profile"));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Confirm deletion" }));
    expect(await screen.findByText("Local profile deleted.")).toBeTruthy();
    expect(await repository.getProfile()).toBeNull();
    expect(screen.getByText("Guest preview")).toBeTruthy();
  });

  it("reports corrupted data and requires confirmation to reset it", async () => {
    const user = userEvent.setup();
    const { storage, service } = localProfile();
    storage.setItem(profileStorageKey, "{");
    setup(service, <Settings />);
    expect((await screen.findByRole("alert")).textContent).toContain("damaged");
    await user.click(button("Delete local profile"));
    await user.click(button("Keep profile"));
    expect(storage.getItem(profileStorageKey)).toBe("{");
    await user.click(button("Delete local profile"));
    await user.click(button("Confirm deletion"));
    expect(await screen.findByText("Local profile deleted.")).toBeTruthy();
    expect(storage.getItem(profileStorageKey)).toBeNull();
  });
});
