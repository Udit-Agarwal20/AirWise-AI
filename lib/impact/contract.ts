import { z } from "zod";
import { modeSchema, factorSchema } from "./factors";

export const calculationVersion = 1;
export const projections = { journey: "Per one-way leg", day: "Per commute day", week: "Per active week",
  month: "Per average month", year: "Per year" } as const;
const periods = z.enum(["journey", "day", "week", "month", "year"]);
const tripSchema = z.strictObject({
  mode: modeSchema.nullable(), distanceKm: z.number().min(0).max(500).nullable(),
  occupancy: z.number().int().min(1).max(99).nullable(), factorId: z.string().min(1).max(80).nullable(),
});
export const scenarioSchema = z.strictObject({
  version: z.literal(1), baseline: tripSchema, alternative: tripSchema, journey: z.enum(["one-way", "return"]).nullable(),
  daysPerWeek: z.number().int().min(0).max(7).nullable(), replacement: z.number().min(0).max(100),
  period: periods, activeWeeks: z.number().int().min(0).max(52).nullable(),
  revision: z.uuid().nullable(), comparisonId: z.string().min(1).max(60).nullable(),
}).refine(({ comparisonId, revision }) => !comparisonId || !!revision);
export type Scenario = z.infer<typeof scenarioSchema>;
export type Trip = z.infer<typeof tripSchema>;

export const unavailableCodes = ["insufficient", "unsupported-mode", "missing-factor", "incompatible", "invalid", "outdated"] as const;
export const unavailableSchema = z.strictObject({
  status: z.literal("unavailable"), code: z.enum(unavailableCodes), message: z.string(),
});
export const emissionEstimateSchema = z.strictObject({
  status: z.literal("estimate"), resultId: z.string().regex(/^[a-f0-9]{16}$/), calculationVersion: z.literal(calculationVersion),
  factorCatalogueVersion: z.string().min(1), scenarioFingerprint: z.string().regex(/^[a-f0-9]{16}$/),
  calculatedAt: z.iso.datetime(), input: scenarioSchema, revision: z.uuid().nullable(),
  baselineFactor: factorSchema.nullable(), alternativeFactor: factorSchema.nullable(),
  gas: factorSchema.shape.gas, boundary: factorSchema.shape.boundary,
  unit: z.enum(["kg CO2/person", "kg CO2e/person"]),
  baseline: z.number().nonnegative(), alternativeOnly: z.number().nonnegative(), scenarioTotal: z.number().nonnegative(),
  difference: z.number(), relative: z.number().nullable(), period: periods, legs: z.number().nonnegative(),
  dataQuality: z.literal("scenario"), comparability: z.literal("compatible"),
  assumptions: z.array(z.string().min(1)), limitations: z.array(z.string().min(1)),
});
export type EmissionEstimate = z.infer<typeof emissionEstimateSchema>;
export type EmissionOutcome = EmissionEstimate | z.infer<typeof unavailableSchema>;

export function issue(code: z.infer<typeof unavailableSchema>["code"], message: string): z.infer<typeof unavailableSchema> {
  return { status: "unavailable", code, message };
}
