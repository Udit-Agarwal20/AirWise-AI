import { describe, expect, it, vi } from "vitest";
import { CloudProfileRepository } from "@/lib/profile/cloud-repository";
import { parseSupabaseConfig } from "@/lib/account/config";
import { equivalentProfiles } from "@/lib/profile/guest-migration";
import { profile } from "../profile-fixtures";

const subject = "00000000-0000-4000-8000-0000000000a1";
const operationId = "00000000-0000-4000-8000-000000000011";
const stored = { revision: operationId, profile };

describe("public account configuration", () => {
  it("accepts a publishable key and HTTPS or loopback HTTP only", () => {
    const key = "sb_publishable_test_only_key";
    expect(parseSupabaseConfig("http://127.0.0.1:54321", key)).toEqual({ url: "http://127.0.0.1:54321", key });
    expect(parseSupabaseConfig("https://example.test", key)).toEqual({ url: "https://example.test", key });
    expect(parseSupabaseConfig("http://example.test", key)).toBeNull();
    expect(parseSupabaseConfig("https://example.test/auth", key)).toBeNull();
    expect(parseSupabaseConfig("https://example.test", "sb_secret_not-a-browser-key")).toBeNull();
    expect(parseSupabaseConfig()).toBeNull();
  });
});

describe("cloud profile repository", () => {
  it("validates records, preserves zeros and sends the signed-in account assertion", async () => {
    const request = vi.fn().mockResolvedValue(Response.json(stored));
    const repository = new CloudProfileRepository(subject, request);
    expect(await repository.getProfile()).toEqual(stored);
    expect(request).toHaveBeenCalledWith("/api/profile", expect.objectContaining({
      method: "GET", cache: "no-store", headers: expect.objectContaining({ "X-AirWise-Account": subject }),
    }));
    expect(equivalentProfiles(profile, { ...profile, cityId: "pune" })).toBe(false);
  });

  it.each([[401, "authentication"], [409, "conflict"], [422, "invalid-cloud"], [503, "network"]])(
    "surfaces HTTP %s without falling back to local storage", async (status, code) => {
      const request = vi.fn().mockResolvedValue(new Response(null, { status }));
      await expect(new CloudProfileRepository(subject, request).getProfile()).rejects.toMatchObject({ code });
    },
  );

  it("rejects invalid and unexpected database records", async () => {
    const request = vi.fn().mockResolvedValue(Response.json({ ...stored, profile: { ...profile, cityId: "fake" } }));
    await expect(new CloudProfileRepository(subject, request).getProfile()).rejects.toMatchObject({ code: "invalid-cloud" });
  });

  it("reuses the same operation and expected revision on an identical retry", async () => {
    const request = vi.fn().mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce(Response.json(stored));
    const makeId = vi.fn(() => operationId);
    const repository = new CloudProfileRepository(subject, request, makeId);
    await expect(repository.saveProfile(profile, null)).rejects.toMatchObject({ code: "network" });
    expect(await repository.saveProfile(profile, null)).toEqual(stored);
    expect(makeId).toHaveBeenCalledTimes(1);
    const body = request.mock.calls[0][1].body;
    expect(request.mock.calls[1][1].body).toBe(body);
    expect(JSON.parse(body)).toEqual({ revision: null, operationId, profile });
  });

  it("requires an expected cloud revision when deleting", async () => {
    const request = vi.fn().mockResolvedValue(Response.json(true));
    const repository = new CloudProfileRepository(subject, request);
    await expect(repository.deleteProfile("unreadable")).rejects.toMatchObject({ code: "conflict" });
    expect(request).not.toHaveBeenCalled();
    await repository.deleteProfile(operationId);
    expect(request.mock.calls[0][1]).toMatchObject({ method: "DELETE", body: JSON.stringify({ revision: operationId }) });
  });
});
