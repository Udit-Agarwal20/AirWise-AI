import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/plan/route";
import { getAirQuality } from "@/lib/air-quality/service";
import { supabaseServer } from "@/lib/account/server";
import { planInput, personas } from "../fixtures/planner/scenarios";

vi.mock("@/lib/air-quality/service", () => ({ getAirQuality: vi.fn() }));
vi.mock("@/lib/account/server", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/account/server")>(), supabaseServer: vi.fn(),
}));

const origin = "http://127.0.0.1:3192";

function request(body: unknown, account?: string) {
  return new Request(origin + "/api/plan", { method: "POST", headers: {
    origin, "content-type": "application/json", ...(account && { "x-airwise-account": account }),
  }, body: JSON.stringify(body) });
}

afterEach(() => { vi.resetAllMocks(); vi.useRealTimers(); });

it("generates a private guest plan using the catalogue city and authoritative forecast service", async () => {
  const { now, environment, revision, profile, cityId, localDate } = planInput();
  vi.useFakeTimers().setSystemTime(now);
  vi.mocked(getAirQuality).mockResolvedValue(environment!);
  const input = { scope: "guest", revision, profile, cityId, localDate };
  const valid = await POST(request(input));
  expect(valid.status).toBe(200);
  expect(valid.headers.get("cache-control")).toBe("private, no-store");
  expect(await valid.json()).toMatchObject({ environment: { source: "modeled", suitableForSafetyTiming: false } });
  expect(getAirQuality).toHaveBeenCalledWith(expect.objectContaining({ id: cityId }));
  expect(vi.mocked(getAirQuality).mock.calls[0]).toHaveLength(1);
  expect((await POST(request({ ...input, inventedAqi: 40 }))).status).toBe(400);
  vi.mocked(getAirQuality).mockRejectedValue(new Error("network"));
  const outage = await POST(request(input));
  expect(outage.status).toBe(200);
  expect(await outage.json()).toMatchObject({ environment: { mode: "general-guidance", aqi: null } });
});

it("uses a verified account and its saved revision, and denies a cross-account assertion", async () => {
  const { now, environment, revision, cityId, localDate } = planInput();
  vi.useFakeTimers().setSystemTime(now);
  vi.mocked(getAirQuality).mockResolvedValue(environment!);
  const rpc = vi.fn().mockResolvedValue({ data: { revision, profile: personas.student }, error: null });
  vi.mocked(supabaseServer).mockResolvedValue({ client: { auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: { id: "owner" } }, error: null }),
  }, rpc } } as unknown as NonNullable<Awaited<ReturnType<typeof supabaseServer>>>);
  const body = { scope: "account", cityId, localDate, revision };
  expect((await POST(request(body, "another-owner"))).status).toBe(401);
  expect(rpc).not.toHaveBeenCalled();
  expect((await POST(request({ ...body, revision: "00000000-0000-4000-8000-000000000200" }, "owner"))).status).toBe(409);
  const accepted = await POST(request(body, "owner"));
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toMatchObject({ cityId, profileRevision: revision });
  expect(rpc).toHaveBeenCalledWith("airwise_get_profile");
});
