import { z } from "zod";
import { modeOptions } from "@/lib/profile/model";

export const modeSchema = z.enum(Object.keys(modeOptions) as [keyof typeof modeOptions, ...(keyof typeof modeOptions)[]]);
export const factorSchema = z.strictObject({
  id: z.string().min(1).max(80), version: z.string().min(1), label: z.string().min(1),
  modes: z.array(modeSchema).min(1), vehicleClass: z.string().min(1), fuel: z.string().min(1),
  value: z.number().positive(), massUnit: z.enum(["kg", "g"]), distanceBasis: z.enum(["vehicle-km", "passenger-km"]),
  gas: z.enum(["CO2", "CO2e"]), boundary: z.enum(["direct", "upstream", "lifecycle"]),
  geography: z.enum(["IN", "GB"]), publicationYear: z.number().int().min(1900), referenceYear: z.number().int().min(1900).nullable(),
  organization: z.string().min(1), url: z.url({ protocol: /^https$/ }), locator: z.string().min(1),
  methodologyUrl: z.url({ protocol: /^https$/ }), assumptions: z.array(z.string().min(1)).min(1),
  limitations: z.array(z.string().min(1)).min(1), reviewedAt: z.iso.date(),
}).refine(({ modes }) => new Set(modes).size === modes.length && modes.every((mode) => !["walk", "cycle", "remote", "none"].includes(mode)));
export const factorCatalogueSchema = z.strictObject({
  version: z.string().min(1), factors: z.array(factorSchema).min(1),
}).refine(({ factors }) => new Set(factors.map(({ id }) => id)).size === factors.length);
export type Factor = z.infer<typeof factorSchema>;
export type FactorCatalogue = z.infer<typeof factorCatalogueSchema>;

export function factorKg(factor: Factor) {
  return factor.massUnit === "g" ? factor.value / 1000 : factor.value;
}

export function factorsForMode(mode: z.infer<typeof modeSchema>, factors: readonly Factor[]) {
  return factors.filter((factor) => factor.geography === "IN" && factor.modes.includes(mode));
}

export function zeroDirectMode(mode: z.infer<typeof modeSchema>) {
  return mode === "walk" || mode === "cycle" || mode === "remote" || mode === "none";
}
