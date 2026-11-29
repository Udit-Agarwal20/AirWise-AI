import { z } from "zod";
import { cityIdSchema } from "@/lib/profile/model";
import { aqiCategory, aqiStandards } from "./standards";

export const pollutantIds = ["pm2_5", "pm10", "nitrogen_dioxide", "sulphur_dioxide", "carbon_monoxide", "ozone"] as const;
export type PollutantId = (typeof pollutantIds)[number];
export const pollutantLabels: Record<PollutantId, string> = {
  pm2_5: "PM2.5", pm10: "PM10", nitrogen_dioxide: "Nitrogen dioxide",
  sulphur_dioxide: "Sulfur dioxide", carbon_monoxide: "Carbon monoxide", ozone: "Ozone",
};

const instant = z.iso.datetime();
const coordinate = z.strictObject({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });
const sourceBase = z.strictObject({
  id: z.string(), name: z.string(), originalSource: z.string(), documentation: z.url(), attribution: z.string(),
  originalSourceUrl: z.url(),
});
const source = z.discriminatedUnion("kind", [
  sourceBase.extend({ kind: z.literal("modeled"), model: z.string(), resolutionKm: z.number().positive().nullable(),
    nativeIntervalHours: z.number().positive().nullable(), station: z.null() }),
  sourceBase.extend({ kind: z.literal("observed"), model: z.null(), resolutionKm: z.null(), nativeIntervalHours: z.null(),
    station: z.strictObject({ id: z.string(), name: z.string().nullable(), coordinates: coordinate }) }),
]);
const aqi = z.strictObject({
  standard: z.enum(aqiStandards), value: z.number().nonnegative(), category: z.string().nullable(), methodology: z.string().nullable(),
}).refine((value) => aqiCategory(value.standard, value.value) === value.category, "AQI category must match the standard");

const point = z.strictObject({
  validAt: instant,
  aqi: aqi.nullable(),
  pollutants: z.record(z.enum(pollutantIds), z.strictObject({
    value: z.number().nonnegative().nullable(), unit: z.literal("μg/m³"),
    averagingMinutes: z.number().positive().nullable(), validAt: instant, sourceId: z.string(),
  })),
});
const current = point.extend({ observedAt: instant.nullable(), intervalSeconds: z.number().int().positive().nullable() });
const snapshotShape = z.strictObject({
  version: z.literal(1),
  location: z.strictObject({
    cityId: cityIdSchema, name: z.string(), timeZone: z.string(), requested: coordinate, grid: coordinate.nullable(),
  }),
  source,
  fetchedAt: instant,
  issuedAt: instant.nullable(),
  current: current.nullable(),
  forecast: z.strictObject({ intervalSeconds: z.number().int().positive(), points: z.array(point).max(168) }),
});

function consistent(snapshot: z.infer<typeof snapshotShape>) {
  if (snapshot.current && (snapshot.source.kind === "modeled") !== (snapshot.current.observedAt === null)) return false;
  if (!snapshot.forecast.points.every((item, index, points) => index === 0 || item.validAt > points[index - 1].validAt)) return false;
  const points = snapshot.current ? [snapshot.current, ...snapshot.forecast.points] : snapshot.forecast.points;
  return points.every((item) => Object.values(item.pollutants)
    .every((pollutant) => pollutant.validAt === item.validAt && pollutant.sourceId === snapshot.source.id));
}

export const snapshotSchema = snapshotShape.refine(consistent, "Inconsistent source or timeline");
export type AirSnapshot = z.infer<typeof snapshotSchema>;
export type ForecastPoint = z.infer<typeof point>;

export const errorCodes = ["INVALID_CITY", "PROVIDER_TIMEOUT", "PROVIDER_RATE_LIMITED", "PROVIDER_UNAVAILABLE",
  "INVALID_PROVIDER_RESPONSE", "ENVIRONMENTAL_DATA_UNAVAILABLE"] as const;
export type AirErrorCode = (typeof errorCodes)[number];

export const environmentalContextSchema = snapshotShape.extend({
  assessedAt: instant,
  cacheExpiresAt: instant,
  quality: z.strictObject({
    freshness: z.enum(["current", "stale", "unknown", "unavailable"]),
    completeness: z.enum(["complete", "partial", "unavailable"]),
    delivery: z.enum(["live", "cache", "fallback"]),
    suitableForSafetyTiming: z.boolean(),
    refreshError: z.enum(errorCodes).nullable(),
  }),
}).refine(consistent, "Inconsistent source or timeline");
export type EnvironmentalContext = z.infer<typeof environmentalContextSchema>;
export const airErrorSchema = z.strictObject({
  error: z.strictObject({ code: z.enum(errorCodes), message: z.string(), retryAfterSeconds: z.number().int().positive().optional() }),
});
