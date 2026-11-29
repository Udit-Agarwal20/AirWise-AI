import { describe, expect, it, vi } from "vitest";
import { findCity } from "@/data/cities";
import { createAirQualityService } from "@/lib/air-quality/cache";
import { environmentalContextSchema, snapshotSchema } from "@/lib/air-quality/contract";
import { AirQualityError } from "@/lib/air-quality/errors";
import { assessEnvironment, freshWindow, localTime, maximumAge } from "@/lib/air-quality/freshness";
import { aqiCategory } from "@/lib/air-quality/standards";
import { contextFixture, fixtureNow, snapshotFixture } from "../fixtures/air-quality/provider";

const delhi = findCity("delhi")!;
const pune = findCity("pune")!;

describe("environmental context", () => {
  it.each([
    ["US_AQI", 0, "Good"], ["US_AQI", 50, "Good"], ["US_AQI", 51, "Moderate"],
    ["US_AQI", 101, "Unhealthy for sensitive groups"], ["US_AQI", 151, "Unhealthy"],
    ["US_AQI", 201, "Very unhealthy"], ["US_AQI", 301, "Hazardous"],
    ["EU_AQI", 20, "Good"], ["EU_AQI", 21, "Fair"], ["EU_AQI", 41, "Moderate"], ["EU_AQI", 101, "Extremely poor"],
    ["IN_CPCB_AQI", 51, "Satisfactory"], ["IN_CPCB_AQI", 101, "Moderately polluted"],
    ["IN_CPCB_AQI", 201, "Poor"], ["IN_CPCB_AQI", 301, "Very poor"], ["IN_CPCB_AQI", 401, "Severe"],
    ["IN_CPCB_AQI", 501, null], ["US_AQI", Infinity, null],
  ] as const)("%s %s yields %s", (standard, value, category) => expect(aqiCategory(standard, value)).toBe(category));

  it("preserves data kind and never substitutes fetch time for issue or observation time", () => {
    const data = contextFixture();
    expect(environmentalContextSchema.safeParse(data).success).toBe(true);
    expect(data.issuedAt).toBeNull();
    expect(data.current?.observedAt).toBeNull();
    expect(data.quality.suitableForSafetyTiming).toBe(false);
    expect(data.quality.completeness).toBe("partial");
    const snapshot = snapshotFixture();
    expect(snapshotSchema.safeParse({ ...snapshot, current: { ...snapshot.current, observedAt: snapshot.fetchedAt } }).success).toBe(false);
  });

  it("uses UTC instants and renders time in the selected city across midnight", () => {
    const data = contextFixture();
    expect(data.forecast.points[0].validAt).toBe("2026-11-29T05:00:00.000Z");
    expect(localTime("2026-11-28T19:00:00.000Z", "Asia/Kolkata", true)).toMatch(/29 Nov.*00:30/);
    expect(localTime("2026-11-28T19:00:00.000Z", "UTC", true)).toMatch(/28 Nov.*19:00/);
  });

  it("distinguishes fresh, stale, unknown and expired contexts", () => {
    const snapshot = snapshotFixture();
    expect(assessEnvironment(snapshot, fixtureNow, fixtureNow, "live")?.quality.freshness).toBe("current");
    expect(assessEnvironment(snapshot, fixtureNow + freshWindow, fixtureNow, "cache")?.quality.freshness).toBe("stale");
    expect(assessEnvironment({ ...snapshot, current: null }, fixtureNow, fixtureNow, "live")?.quality.freshness).toBe("unknown");
    expect(assessEnvironment(snapshot, fixtureNow + maximumAge + 1, fixtureNow, "fallback")).toBeNull();
    expect(assessEnvironment({ ...snapshot, current: null, forecast: { ...snapshot.forecast, points: [] } }, fixtureNow, fixtureNow, "live")).toBeNull();
  });

  it("rejects contradictory AQI categories and duplicate points", () => {
    const data = contextFixture();
    const point = data.forecast.points[0];
    expect(environmentalContextSchema.safeParse({ ...data, forecast: { ...data.forecast, points: [point, point] } }).success).toBe(false);
    expect(environmentalContextSchema.safeParse({ ...data,
      current: { ...data.current, aqi: { ...data.current?.aqi, category: "CPCB branding by mistake" } } }).success).toBe(false);
  });
});

describe("environmental cache", () => {
  it("deduplicates concurrent misses, serves hits and refreshes after TTL", async () => {
    let now = fixtureNow;
    const provider = vi.fn(async () => snapshotFixture("delhi", now));
    const service = createAirQualityService({ provider, now: () => now, ttlMs: 1000 });
    const [first, second] = await Promise.all([service.get(delhi), service.get(delhi)]);
    expect(first).toEqual(second);
    expect(provider).toHaveBeenCalledTimes(1);
    expect((await service.get(delhi)).quality.delivery).toBe("cache");
    now += 1500;
    expect((await service.get(delhi)).quality.delivery).toBe("live");
    expect(provider).toHaveBeenCalledTimes(2);
  });

  it("isolates cities and evicts the least recently accessed entries", async () => {
    const provider = vi.fn(async (city: typeof delhi) => snapshotFixture(city.id));
    const service = createAirQualityService({ provider, now: () => fixtureNow, capacity: 1 });
    expect((await service.get(delhi)).location.cityId).toBe("delhi");
    expect((await service.get(pune)).location.cityId).toBe("pune");
    expect((await service.get(delhi)).quality.delivery).toBe("live");
    expect(provider).toHaveBeenCalledTimes(3);
  });

  it("labels last known data on failure, throttles repeats and rejects expired data", async () => {
    let now = fixtureNow;
    const provider = vi.fn().mockResolvedValueOnce(snapshotFixture()).mockRejectedValue(new AirQualityError("PROVIDER_UNAVAILABLE"));
    const service = createAirQualityService({ provider, now: () => now, ttlMs: 1000 });
    await service.get(delhi);
    now += 1100;
    expect((await service.get(delhi)).quality).toMatchObject({ delivery: "fallback", freshness: "stale", refreshError: "PROVIDER_UNAVAILABLE" });
    await service.get(delhi);
    expect(provider).toHaveBeenCalledTimes(2);
    now = fixtureNow + maximumAge + 1000;
    await expect(service.get(delhi)).rejects.toMatchObject({ code: "PROVIDER_UNAVAILABLE" });
  });

  it("does not cache invalid data and applies shared retry-after across cities", async () => {
    const provider = vi.fn().mockRejectedValue(new AirQualityError("PROVIDER_RATE_LIMITED", 120));
    const service = createAirQualityService({ provider, now: () => fixtureNow });
    await expect(service.get(delhi)).rejects.toMatchObject({ code: "PROVIDER_RATE_LIMITED", retryAfterSeconds: 120 });
    await expect(service.get(pune)).rejects.toMatchObject({ code: "PROVIDER_RATE_LIMITED" });
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
