// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AccountControls } from "@/components/account/account-controls";
import { AccountForm } from "@/components/account/account-form";
import { GuestMigration } from "@/components/account/guest-migration";
import { LocalProfileRepository, profileStorageKey } from "@/lib/profile/local-repository";
import { profile } from "../profile-fixtures";

const mocks = vi.hoisted(() => ({
  useProfile: vi.fn(), replace: vi.fn(), accountChanged: vi.fn(), save: vi.fn(), refresh: vi.fn(), submit: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/components/profile/profile-provider", () => ({ useProfile: mocks.useProfile }));
vi.mock("@/lib/account/browser", () => ({ submitAccount: mocks.submit }));

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
}
afterEach(() => { cleanup(); window.localStorage.clear(); vi.resetAllMocks(); });

const revision = "00000000-0000-4000-8000-000000000011";
const cloud = { revision, profile };
const local = new LocalProfileRepository();

function configure(record: typeof cloud | null = null) {
  mocks.useProfile.mockReturnValue({ state: { status: "ready", record }, record, save: mocks.save, refresh: mocks.refresh,
    account: { status: "signed-in", id: revision }, accountConfigured: true, accountChanged: mocks.accountChanged,
    guardNavigation: () => true });
}

const button = (name: string) => screen.getByRole("button", { name });

describe("account interface", () => {
  it("keeps guest access available without cloud configuration", () => {
    mocks.useProfile.mockReturnValue({ account: { status: "guest" } });
    render(<AccountForm screen="sign-in" configured={false} />);
    expect(screen.getByText(/unavailable until Supabase/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Continue as guest" }).getAttribute("href")).toBe("/dashboard");
    expect(screen.queryByLabelText("Password")).toBeNull();
  });

  it("validates credentials, displays failures and refreshes the account after sign-in", async () => {
    const user = userEvent.setup();
    configure();
    mocks.submit.mockResolvedValueOnce({ ok: false, message: "Sign-in failed." }).mockResolvedValueOnce({ ok: true, outcome: "signed-in" });
    render(<AccountForm screen="sign-in" configured />);
    await user.click(button("Sign in"));
    expect(screen.getByRole("alert").textContent).toContain("highlighted");
    expect(mocks.submit).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Email address"), "test@example.test");
    await user.type(screen.getByLabelText("Password"), "Example-password");
    await user.click(button("Sign in"));
    expect((await screen.findByText("Sign-in failed.")).textContent).toContain("failed");
    await user.click(button("Sign in"));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/dashboard"));
    expect(mocks.accountChanged).toHaveBeenCalledTimes(1);
  });

  it("refreshes application account state after a confirmed sign-out result", async () => {
    configure();
    const user = userEvent.setup();
    mocks.submit.mockResolvedValue({ ok: true, outcome: "signed-out" });
    render(<AccountControls />);
    await user.click(button("Sign out"));
    expect(mocks.submit).toHaveBeenCalledWith("sign-out");
    expect(mocks.accountChanged).toHaveBeenCalledTimes(1);
  });
});

describe("explicit guest import", () => {
  it("never uploads before consent and verifies the cloud copy before offering local deletion", async () => {
    await local.saveProfile(profile, null);
    configure();
    mocks.save.mockResolvedValue({ status: "saved", record: cloud });
    mocks.refresh.mockResolvedValue({ status: "ready", record: cloud });
    const user = userEvent.setup();
    const rendered = render(<GuestMigration />);
    const importButton = await screen.findByRole("button", { name: "Import browser profile" });
    expect(mocks.save).not.toHaveBeenCalled();
    await user.click(importButton);
    expect(await screen.findByText(/Cloud import verified/)).toBeTruthy();
    expect(await local.getProfile()).not.toBeNull();
    configure(cloud);
    rendered.rerender(<GuestMigration />);
    await user.click(button("Delete browser copy"));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Confirm browser deletion" }));
    expect(await screen.findByText(/Browser copy deleted/)).toBeTruthy();
    expect(await local.getProfile()).toBeNull();
  });

  it("preserves both records when declining replacement and requires a distinct confirmation to replace", async () => {
    await local.saveProfile({ ...profile, cityId: "pune" }, null);
    configure(cloud);
    const user = userEvent.setup();
    render(<GuestMigration />);
    await user.click(await screen.findByRole("button", { name: "Continue with cloud profile" }));
    expect(mocks.save).not.toHaveBeenCalled();
    await user.click(button("Review browser copy"));
    await user.click(button("Replace cloud profile"));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(mocks.save).not.toHaveBeenCalled();
    expect((await local.getProfile())?.profile.cityId).toBe("pune");
  });

  it("reports revision conflicts and leaves the guest profile available for retry", async () => {
    await local.saveProfile(profile, null);
    configure();
    mocks.save.mockResolvedValueOnce({ status: "failed", error: "conflict" });
    const user = userEvent.setup();
    render(<GuestMigration />);
    await user.click(await screen.findByRole("button", { name: "Import browser profile" }));
    expect((await screen.findByRole("alert")).textContent).toContain("cloud profile changed");
    expect(await local.getProfile()).not.toBeNull();
  });

  it("leaves unreadable local bytes untouched and offers no upload", async () => {
    configure();
    window.localStorage.setItem(profileStorageKey, "{broken");
    render(<GuestMigration />);
    expect(await screen.findByText(/browser copy could not be read/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Import browser profile" })).toBeNull();
    expect(window.localStorage.getItem(profileStorageKey)).toBe("{broken");
  });
});
