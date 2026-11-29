import { z } from "zod";
import { findCity, type CityId } from "@/data/cities";
import { environmentalContextSchema } from "@/lib/air-quality/contract";
import { freshWindow, maximumAge } from "@/lib/air-quality/freshness";
import { cityIdSchema } from "@/lib/profile/model";

const concentrationUnit = "μg/m³";
export const proxyUnit = "μg·h/m³";
export const referenceSchema = z.strictObject({
  cityId: cityIdSchema, value: z.number().nonnegative().max(10000), unit: z.literal(concentrationUnit),
  provider: z.string().min(1), sourceId: z.string().min(1), originalSource: z.string().min(1),
  kind: z.enum(["modeled", "observed"]), validAt: z.iso.datetime(), issuedAt: z.iso.datetime().nullable(),
  resolutionKm: z.number().positive().nullable(),
});
export type OutdoorReference = z.infer<typeof referenceSchema>;
const durations = {
  baselineMinutes: z.number().min(0).max(1440).nullable(), alternativeMinutes: z.number().min(0).max(1440).nullable(),
  unit: z.literal(concentrationUnit),
};
export const exposureSchema = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("hypothetical"), ...durations, concentration: z.number().min(0).max(10000).nullable() }),
  z.strictObject({ source: z.literal("regional"), ...durations, cityId: cityIdSchema }),
]);
const proxySchema = z.strictObject({
  status: z.literal("proxy"), version: z.literal(1), source: z.enum(["hypothetical", "regional"]),
  concentration: z.number().nonnegative(), concentrationUnit: z.literal(concentrationUnit), unit: z.literal(proxyUnit),
  baselineMinutes: z.number().nonnegative(), alternativeMinutes: z.number().nonnegative(), reference: referenceSchema.nullable(),
  baseline: z.number().nonnegative(), alternative: z.number().nonnegative(), difference: z.number(),
});
export type ExposureOutcome = z.infer<typeof proxySchema> | { status: "unavailable"; code: "environment" | "insufficient" | "invalid" };
export type ExposureInput = z.infer<typeof exposureSchema>;

export function getOutdoorReference(raw: unknown, cityId: CityId | undefined, now: number): OutdoorReference | null {
  if (!cityId || !Number.isFinite(now)) return null;
  const normalized = environmentalContextSchema.safeParse(raw);
  if (!normalized.success) return null;
  const context = normalized.data;
  const city = findCity(cityId);
  if (!city || context.location.cityId !== cityId || context.location.requested.latitude !== city.latitude
    || context.location.requested.longitude !== city.longitude || context.quality.freshness !== "current"
    || context.quality.delivery === "fallback" || context.quality.completeness === "unavailable" || !context.current) return null;
  const point = context.current.pollutants.pm2_5;
  const timestamp = context.source.kind === "observed" ? context.current.observedAt! : point.validAt;
  const age = now - Date.parse(timestamp);
  const fetchedAgo = now - Date.parse(context.fetchedAt);
  const issuedAgo = context.issuedAt ? now - Date.parse(context.issuedAt) : null;
  if (age < 0 || age > freshWindow || fetchedAgo < -300_000 || fetchedAgo > freshWindow
    || (issuedAgo !== null && (issuedAgo < 0 || issuedAgo > maximumAge))) return null;
  const reference = referenceSchema.safeParse({
    cityId, value: point.value, unit: point.unit, provider: context.source.name, originalSource: context.source.originalSource,
    sourceId: context.source.id, kind: context.source.kind, validAt: timestamp, issuedAt: context.issuedAt,
    resolutionKm: context.source.resolutionKm,
  });
  return reference.success ? reference.data : null;
}

export function validateExposureResult(raw: unknown, original: unknown, environmental: unknown, now: number) {
  const input = exposureSchema.safeParse(original);
  const outcome = proxySchema.safeParse(raw);
  if (!input.success || !outcome.success) return false;
  const scenario = input.data;
  const result = outcome.data;
  const reference = scenario.source === "regional" ? getOutdoorReference(environmental, scenario.cityId, now) : null;
  const concentration = scenario.source === "hypothetical" ? scenario.concentration : reference?.value;
  if (concentration == null || scenario.baselineMinutes === null || scenario.alternativeMinutes === null) return false;
  const baseline = (scenario.baselineMinutes * concentration) / 60;
  const alternative = (scenario.alternativeMinutes * concentration) / 60;
  return result.source === scenario.source && result.concentration === concentration &&
    result.baselineMinutes === scenario.baselineMinutes && result.alternativeMinutes === scenario.alternativeMinutes &&
    JSON.stringify(result.reference) === JSON.stringify(reference) &&
    result.baseline === baseline && result.alternative === alternative && result.difference === baseline - alternative;
}

export function estimateExposure(raw: unknown, environmental: unknown, now: number): ExposureOutcome {
  const checked = exposureSchema.safeParse(raw);
  if (!checked.success) return { status: "unavailable", code: "invalid" };
  const data = checked.data;
  const reference = data.source === "regional" ? getOutdoorReference(environmental, data.cityId, now) : null;
  if (data.source === "regional" && !reference) return { status: "unavailable", code: "environment" };
  const concentration = data.source === "hypothetical" ? data.concentration : reference!.value;
  const { baselineMinutes, alternativeMinutes } = data;
  if (concentration === null || baselineMinutes === null || alternativeMinutes === null) {
    return { status: "unavailable", code: "insufficient" };
  }
  const baseline = concentration * baselineMinutes / 60;
  const alternative = concentration * alternativeMinutes / 60;
  const result = {
    status: "proxy", version: 1, source: data.source, concentration, concentrationUnit, unit: proxyUnit,
    baselineMinutes, alternativeMinutes, reference, baseline, alternative, difference: baseline - alternative,
  } as const;
  return validateExposureResult(result, data, environmental, now) ? result : { status: "unavailable", code: "invalid" };
}
