import { describe, expect, it, vi } from "vitest";
import { findCity } from "@/data/cities";
import { createOpenMeteo, normalizeOpenMeteo } from "@/lib/air-quality/providers/open-meteo";
import { fixtureNow, providerFixture } from "../fixtures/air-quality/provider";

const delhi = findCity("delhi")!;

describe("Open-Meteo adapter", () => {
  it("requests only the catalogue point and verified CAMS parameters", async () => {
    const request = vi.fn().mockResolvedValue(Response.json(providerFixture()));
    const read = createOpenMeteo({ request, now: () => fixtureNow });
    const data = await read(delhi);
    const [url, options] = request.mock.calls[0];
    expect(url.origin).toBe("https://air-quality-api.open-meteo.com");
    expect(url.pathname).toBe("/v1/air-quality");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ latitude: "28.65", longitude: "77.23",
      domains: "cams_global", timezone: "GMT", timeformat: "unixtime", forecast_days: "5" });
    expect(url.searchParams.get("current")).toBe("us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone");
    expect(url.searchParams.get("hourly")).toBe(url.searchParams.get("current"));
    expect(options).toMatchObject({ cache: "no-store", redirect: "error" });
    expect(data.current?.pollutants.sulphur_dioxide).toMatchObject({ value: 0, unit: "μg/m³" });
    expect(data.forecast.points[4].pollutants.pm2_5.value).toBeNull();
  });

  it.each([
    ["HTTP 400", () => new Response("", { status: 400 }), "INVALID_PROVIDER_RESPONSE"],
    ["invalid JSON", () => new Response("{"), "INVALID_PROVIDER_RESPONSE"],
    ["missing timezone", () => Response.json({ current: {} }), "INVALID_PROVIDER_RESPONSE"],
    ["unexpected unit", () => Response.json({ ...providerFixture(), current_units: { ...providerFixture().current_units, ozone: "ppm" } }), "INVALID_PROVIDER_RESPONSE"],
    ["misaligned arrays", () => Response.json({ ...providerFixture(), hourly: { ...providerFixture().hourly, pm10: [1] } }), "INVALID_PROVIDER_RESPONSE"],
    ["negative value", () => Response.json({ ...providerFixture(), current: { ...providerFixture().current, pm2_5: -1 } }), "INVALID_PROVIDER_RESPONSE"],
    ["duplicate timestamp", () => {
      const raw = providerFixture();
      raw.hourly.time[1] = raw.hourly.time[0];
      return Response.json(raw);
    }, "INVALID_PROVIDER_RESPONSE"],
  ] as const)("rejects %s without retrying", async (_, response, code) => {
    const request = vi.fn().mockResolvedValue(response());
    await expect(createOpenMeteo({ request })(delhi)).rejects.toMatchObject({ code });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("preserves missing variables and empty time arrays", () => {
    const raw = providerFixture();
    const data = normalizeOpenMeteo({ ...raw, current: { ...raw.current, ozone: undefined }, hourly: { time: [] } }, delhi, fixtureNow);
    expect(data.current?.pollutants.ozone.value).toBeNull();
    expect(data.forecast.points).toEqual([]);
  });

  it("sorts tuples without misaligning readings", () => {
    const raw = providerFixture();
    const before = normalizeOpenMeteo(raw, delhi, fixtureNow).forecast.points;
    for (const field of Object.values(raw.hourly)) field.reverse();
    expect(normalizeOpenMeteo(raw, delhi, fixtureNow).forecast.points).toEqual(before);
  });

  it("honors Retry-After and skips retries on throttles", async () => {
    const request = vi.fn().mockResolvedValue(new Response("", { status: 429, headers: { "Retry-After": "120" } }));
    await expect(createOpenMeteo({ request })(delhi)).rejects.toMatchObject({ code: "PROVIDER_RATE_LIMITED", retryAfterSeconds: 120 });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("performs one retry for network or 5xx errors and never loops", async () => {
    const request = vi.fn().mockRejectedValueOnce(new TypeError("network")).mockResolvedValue(new Response("", { status: 500 }));
    await expect(createOpenMeteo({ request, pause: async () => {} })(delhi)).rejects.toMatchObject({ code: "PROVIDER_UNAVAILABLE" });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("cuts off the request on timeout without retrying", async () => {
    const request = vi.fn<typeof fetch>((_url, options) => new Promise((_resolve, reject) =>
      options?.signal?.addEventListener("abort", () => reject(options.signal?.reason), { once: true })));
    await expect(createOpenMeteo({ request, timeoutMs: 10 })(delhi)).rejects.toMatchObject({ code: "PROVIDER_TIMEOUT" });
    expect(request).toHaveBeenCalledTimes(1);
  });
});
