import { environmentalContextSchema, pollutantIds, type AirErrorCode, type AirSnapshot, type EnvironmentalContext, type ForecastPoint } from "./contract";

const hour = 3600_000;
export const freshWindow = 2 * hour;
export const maximumAge = 12 * hour;

export function hasReadings(point?: ForecastPoint | null) {
  return !!point && (point.aqi !== null || pollutantIds.some((id) => point.pollutants[id].value !== null));
}

export function assessEnvironment(snapshot: AirSnapshot, now: number, expires: number,
  delivery: EnvironmentalContext["quality"]["delivery"], refreshError: AirErrorCode | null = null): EnvironmentalContext | null {
  const fetchAge = now - Date.parse(snapshot.fetchedAt);
  if (fetchAge < -5 * 60_000 || fetchAge > maximumAge) return null;
  const currentAt = snapshot.source.kind === "observed" ? snapshot.current?.observedAt : snapshot.current?.validAt;
  const age = currentAt ? now - Date.parse(currentAt) : null;
  const issueAge = snapshot.issuedAt ? now - Date.parse(snapshot.issuedAt) : null;
  if (issueAge !== null && (issueAge < 0 || issueAge > maximumAge)) return null;

  const current = age !== null && age >= 0 && age <= maximumAge && hasReadings(snapshot.current) ? snapshot.current : null;
  const points = snapshot.forecast.points.filter((point) => Date.parse(point.validAt) >= now);
  if (!current && !points.some(hasReadings)) return null;
  const freshness = delivery === "fallback" || fetchAge > freshWindow
    ? "stale" : !current || age === null ? "unknown" : age > freshWindow ? "stale" : "current";
  const interval = snapshot.forecast.intervalSeconds * 1000;
  const complete = current?.aqi && pollutantIds.every((id) => current.pollutants[id].value !== null)
    && points.length >= 24
    && points.every((point, index) => point.aqi !== null && pollutantIds.every((id) => point.pollutants[id].value !== null)
      && (index === 0 || Date.parse(point.validAt) - Date.parse(points[index - 1].validAt) === interval));

  return environmentalContextSchema.parse({
    ...snapshot, current,
    assessedAt: new Date(now).toISOString(), cacheExpiresAt: new Date(expires).toISOString(),
    forecast: { ...snapshot.forecast, points },
    quality: {
      freshness, completeness: complete ? "complete" : "partial", delivery, refreshError,
      suitableForSafetyTiming: freshness === "current" && issueAge !== null && !!complete,
    },
  });
}

export function localTime(value: string, timezone: string, short = false) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: timezone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
    ...(!short && { timeZoneName: "short" }),
  }).format(new Date(value));
}

// Recheck before a retained snapshot crosses a scientific freshness boundary.
export function nextEnvironmentRecheck(context: EnvironmentalContext) {
  const assessed = Date.parse(context.assessedAt);
  const currentAt = context.current?.observedAt ?? context.current?.validAt;
  const dates = [Date.parse(context.fetchedAt) + maximumAge + 1];
  if (context.issuedAt) dates.push(Date.parse(context.issuedAt) + maximumAge + 1);
  if (currentAt) dates.push(Date.parse(currentAt) + maximumAge + 1);
  if (context.quality.delivery !== "fallback") dates.push(Date.parse(context.cacheExpiresAt));
  if (context.quality.freshness === "current") {
    dates.push(Date.parse(context.fetchedAt) + freshWindow + 1);
    if (currentAt) dates.push(Date.parse(currentAt) + freshWindow + 1);
  }
  const future = dates.filter((date) => date > assessed);
  return future.length ? Math.min(...future) : null;
}
