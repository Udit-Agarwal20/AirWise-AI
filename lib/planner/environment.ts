import { environmentalContextSchema } from "@/lib/air-quality/contract";
import { freshWindow } from "@/lib/air-quality/freshness";
import type { CityId } from "@/data/cities";
import type { PlanEnvironment } from "./contract";

export function assessPlanningEnvironment(raw: unknown, cityId: CityId, now: number, sameDate: boolean): PlanEnvironment {
  const parsed = environmentalContextSchema.safeParse(raw);
  const empty: PlanEnvironment = {
    mode: "general-guidance", reason: raw == null ? "unavailable" : "unsupported-standard",
    source: null, sourceId: null, sourceName: null, freshness: "unavailable", completeness: "unavailable",
    aqi: null, validAt: null, fetchedAt: null, issuedAt: null, suitableForSafetyTiming: false,
  };
  if (!parsed.success) return empty;
  const data = parsed.data;
  if (data.location.cityId !== cityId) return { ...empty, mode: "unavailable", reason: "mismatch" };
  const validAt = data.current?.observedAt ?? data.current?.validAt ?? null;
  const aqi = data.current?.aqi ?? null;
  const age = validAt ? now - Date.parse(validAt) : null;
  const fetchAge = now - Date.parse(data.fetchedAt);
  const issueAge = data.issuedAt ? now - Date.parse(data.issuedAt) : null;
  const freshness = data.quality.delivery === "fallback" || data.quality.freshness === "stale" ||
    fetchAge > freshWindow || (age !== null && age > freshWindow)
    ? "stale" : data.quality.freshness !== "current" ? data.quality.freshness
      : age === null || age < 0 || fetchAge < -5 * 60_000 ? "unknown" : "current";
  const available: PlanEnvironment = {
    ...empty, source: data.source.kind, sourceId: data.source.id, sourceName: data.source.name,
    freshness, completeness: data.quality.completeness, fetchedAt: data.fetchedAt, validAt, issuedAt: data.issuedAt,
  };
  if (freshness !== "current") return { ...available, reason: freshness };
  if (!sameDate) return { ...available, reason: "other-date" };
  if (aqi?.standard === "EU_AQI" || (aqi && !aqi.category)
    || data.forecast.points.some((point) => point.aqi && aqi && point.aqi.standard !== aqi.standard)) {
    return available;
  }
  const incomplete = data.quality.completeness !== "complete" || !aqi;
  return {
    ...available, mode: incomplete ? "limited-context" : "contextual", reason: incomplete ? "partial" : "current",
    aqi: aqi?.category ? { standard: aqi.standard, value: aqi.value, category: aqi.category } : null,
    suitableForSafetyTiming: !incomplete && data.quality.suitableForSafetyTiming && issueAge !== null &&
      issueAge >= 0 && issueAge <= freshWindow,
  };
}

export function elevated(environment: PlanEnvironment) {
  const aqi = environment.aqi;
  return environment.freshness === "current" && !!aqi
    && ((aqi.standard === "US_AQI" && aqi.value > 100) || (aqi.standard === "IN_CPCB_AQI" && aqi.value > 200));
}

export function environmentIdentity(value: PlanEnvironment) {
  return JSON.stringify([value.reason, value.source, value.sourceId, value.freshness, value.completeness, value.aqi?.standard,
    value.aqi?.category, value.issuedAt, value.suitableForSafetyTiming]);
}
