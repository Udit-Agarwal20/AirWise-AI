import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ProfileProvider, useProfile } from "@/components/profile/profile-provider";
import { LocalProfileRepository, profileStorageKey } from "@/lib/profile/local-repository";
import { createDraft } from "@/lib/profile/model";
import { ProfileService } from "@/lib/profile/service";
import { memoryStorage, profile } from "../profile-fixtures";

const revision = "00000000-0000-4000-8000-000000000003";
const fixture = () => {
  const storage = memoryStorage();
  return { storage, repository: new LocalProfileRepository(() => storage, () => revision) };
};

describe("local profile repository", () => {
  it("round-trips a versioned profile, including zero values and optional fields", async () => {
    const { storage, repository } = fixture();
    const withZero = { ...profile, transport: { mode: "cycle" as const, distanceKm: 0 } };
    expect(await repository.getProfile()).toBeNull();
    const record = await repository.saveProfile(withZero, null);
    expect(JSON.parse(storage.getItem(profileStorageKey) ?? "")).toEqual({ version: 1, revision, profile: withZero });
    expect(await repository.getProfile()).toEqual(record);
  });

  it.each([
    ["not json", "corrupt"],
    [JSON.stringify({ version: 2, revision, profile }), "unsupported"],
    [JSON.stringify({ version: 1, revision, profile: { ...profile, cityId: "fake" } }), "corrupt"],
    [JSON.stringify({ version: 1, revision, profile: { ...profile, sensitive: true } }), "corrupt"],
  ])("preserves unreadable data until explicitly reset", async (raw, code) => {
    const { storage, repository } = fixture();
    storage.setItem(profileStorageKey, raw);
    await expect(repository.getProfile()).rejects.toMatchObject({ code });
    await expect(repository.saveProfile(profile, null)).rejects.toMatchObject({ code });
    expect(storage.getItem(profileStorageKey)).toBe(raw);
    await repository.deleteProfile("unreadable");
    expect(await repository.getProfile()).toBeNull();
  });

  it("validates writes and rejects stale saves and resets", async () => {
    const { repository } = fixture();
    await expect(repository.saveProfile({ ...profile, timeZone: "bad" }, null)).rejects.toMatchObject({ code: "write" });
    await repository.saveProfile(profile, null);
    await expect(repository.saveProfile(profile, null)).rejects.toMatchObject({ code: "conflict" });
    await expect(repository.deleteProfile("unreadable")).rejects.toMatchObject({ code: "conflict" });
    await repository.deleteProfile(revision);
    expect(await repository.getProfile()).toBeNull();
  });

  it("reports unavailable storage and write failure without claiming persistence", async () => {
    const getBlocked = () => { throw new Error("Blocked"); };
    const blocked = new ProfileService(new LocalProfileRepository(getBlocked));
    expect(await blocked.load()).toEqual({ status: "failed", error: "unavailable" });
    const storage = memoryStorage();
    const repository = new LocalProfileRepository(() => ({ ...storage, setItem() { throw new Error("Quota"); } }), () => revision);
    const service = new ProfileService(repository);
    expect(await service.save(createDraft(profile), null)).toEqual({ status: "failed", error: "write" });
    expect(await repository.getProfile()).toBeNull();
  });

  it("renders its loading state on the server without opening storage", () => {
    const factory = vi.fn(() => memoryStorage());
    const service = new ProfileService(new LocalProfileRepository(factory));
    function Probe() { return <p>{useProfile().state.status}</p>; }
    expect(renderToString(<ProfileProvider service={service}><Probe /></ProfileProvider>)).toContain("loading");
    expect(factory).not.toHaveBeenCalled();
  });
});
