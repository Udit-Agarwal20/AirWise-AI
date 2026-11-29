import type { Scenario } from "@/lib/impact/contract";
import { fixtureNow } from "../air-quality/provider";

export const impactNow = fixtureNow;
export const petrol = "in-2015-petrol-hatchback-1000";
export const diesel = "in-2015-diesel-sedan-2000";
export const bus = "in-2015-intracity-diesel-bus";

export const commute: Scenario = {
  version: 1,
  baseline: { mode: "car", distanceKm: 10, occupancy: 1, factorId: petrol },
  alternative: { mode: "public", distanceKm: 12, occupancy: null, factorId: bus },
  journey: "return", daysPerWeek: 5, replacement: 100, period: "week", activeWeeks: null,
  revision: null, comparisonId: null,
};
