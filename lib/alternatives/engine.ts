import { z } from "zod";
import { alternativeIds, sustainableGuidance, type AlternativeId } from "@/data/guidance/sustainable-guidance";
import { elevated } from "@/lib/planner/environment";
import { environmentSchema } from "@/lib/planner/contract";
import { profileSchema, travels, type UserProfile } from "@/lib/profile/model";
import { assessmentSchema } from "@/lib/indoor/engine";

const option = z.enum(["transit", "carpool", "remote", "walk", "cycle", "delivery"]);
export const travelOptions = { transit: "Public transport available", carpool: "Shared ride available",
  remote: "Remote participation permitted", walk: "Walking is a practical option", cycle: "Cycling with existing equipment is practical",
  delivery: "Delivery service is already available" } satisfies Record<z.infer<typeof option>, string>;
export const travelSessionSchema = z.partialRecord(option, z.enum(["yes", "no", "unknown"]));
export type TravelSession = z.infer<typeof travelSessionSchema>;

const inputSchema = z.strictObject({ profile: profileSchema, options: travelSessionSchema,
  environment: environmentSchema.nullable(), assessment: assessmentSchema });
type Input = z.infer<typeof inputSchema>;
const contrast = z.strictObject({ id: z.enum(alternativeIds), feasibility: z.enum(["reported", "conditional"]),
  impactEligible: z.boolean() });
const comparisons = z.array(contrast).max(alternativeIds.length);
export type Comparison = z.infer<typeof contrast>;

const replacements: Partial<Record<AlternativeId, NonNullable<UserProfile["transport"]["mode"]>>> = {
  transit: "public", carpool: "shared", remote: "remote", walk: "walk", cycle: "cycle",
};
type TravelOption = keyof TravelSession;
const paidBudgets = ["low", "moderate", "flexible"];
const motor = ["car", "motorcycle"];

function feasibility(id: AlternativeId, { profile, options, environment, assessment }: Input): Comparison["feasibility"] | null {
  const { transport, routine, household, budget } = profile;
  const entry = sustainableGuidance[id];
  const privateTrip = !!transport.mode && motor.includes(transport.mode);
  const traveling = travels(transport.mode) && transport.daysPerWeek !== 0;
  const paid = paidBudgets.includes(budget ?? "");
  const flexibleErrands = routine.filter((r) => r.schedule === "flexible" && !r.constraint && ["errands", "shopping"].includes(r.category));
  if (assessment.emergency || (entry.cost === "check" && !paid)) return null;
  switch (id) {
    case "idle": return traveling && transport.mode === "car" ? "conditional" : null;
    case "maintenance": return traveling && privateTrip ? "conditional" : null;
    case "errands": return flexibleErrands.length > 1 && household.activityFlexibility !== "fixed" ? "conditional" : null;
    case "delivery": return flexibleErrands.length && options.delivery === "yes" && household.activityFlexibility !== "fixed" ? "reported" : null;
    case "less-smoke": return assessment.incense === "yes" ? "reported" : null;
    case "cleaner-fuel": return household.cooking === "solid" && assessment.purchase === "yes" && (budget === "moderate" || budget === "flexible") ? "conditional" : null;
    case "disposal": return assessment.waste === "yes" ? "conditional" : null;
    case "reporting": return assessment.waste === "yes" ? "conditional" : null;
  }
  if (!traveling || transport.distanceKm === 0 || transport.mode === replacements[id] || transport.alternatives === "no" || transport.alternatives === "na"
    || transport.flexibility === "fixed" || household.activityFlexibility === "fixed"
    || routine.some((r) => r.category === "commute" && (r.constraint || r.schedule === "fixed"))) return null;
  const choice = options[id as TravelOption];
  if (choice === "no") return null;
  if (id === "remote") {
    return choice === "yes" && !routine.some((r) => (r.category === "school" || r.category === "work")
      && (r.schedule === "fixed" || !!r.constraint)) ? "reported" : null;
  }
  if (id === "walk" || id === "cycle") {
    // Explicit opt-in and current non-elevated regional context are screening inputs only.
    return choice === "yes" && environment?.aqi && environment.freshness === "current" && (environment.reason === "current" || environment.reason === "partial")
      && environment.aqi.standard !== "EU_AQI" && !elevated(environment)
      ? "conditional" : null;
  }
  return choice === "yes" ? "reported" : "conditional";
}

function impactEligible(id: AlternativeId) { return id in replacements; }

export function validateComparisons(raw: unknown, input: Input) {
  const result = comparisons.safeParse(raw);
  const checked = inputSchema.safeParse(input);
  return result.success && checked.success && new Set(result.data.map(({ id }) => id)).size === result.data.length &&
    result.data.every((candidate) => candidate.feasibility === feasibility(candidate.id, checked.data)
      && candidate.impactEligible === impactEligible(candidate.id));
}

export function sustainableComparisons(raw: unknown): Comparison[] {
  const input = inputSchema.parse(raw);
  const result = alternativeIds.flatMap((id) => {
    const status = feasibility(id, input);
    return status ? [{ id, feasibility: status, impactEligible: impactEligible(id) }] : [];
  }).sort((a, b) => Number(b.feasibility === "reported") - Number(a.feasibility === "reported")
    || sustainableGuidance[a.id].priority - sustainableGuidance[b.id].priority || a.id.localeCompare(b.id));
  return validateComparisons(result, input) ? result : [];
}

export const handoffSchema = z.strictObject({
  version: z.literal(1), revision: z.uuid(), cityId: profileSchema.shape.cityId, alternativeId: z.enum(alternativeIds),
  feasibility: z.enum(["reported", "conditional"]),
  baselineMode: z.enum(["walk", "cycle", "public", "car", "motorcycle", "shared", "mixed", "other"]),
  alternativeMode: z.enum(["walk", "cycle", "public", "shared", "remote"]),
  distanceKm: z.number().min(0).max(500).nullable(), daysPerWeek: z.number().int().min(0).max(7).nullable(),
  occupancy: z.number().int().min(1).max(99).nullable(), environmentalSource: z.enum(["modeled", "observed"]).nullable(),
  environmentalFreshness: z.enum(["current", "stale", "unknown", "unavailable"]),
  routineActivityId: z.uuid().nullable(),
});
export type ImpactHandoff = z.infer<typeof handoffSchema>;

export function makeHandoff(input: Input, comparison: Comparison, revision: string, occupancy: number | null) {
  if (!comparison.impactEligible || !validateComparisons([comparison], input)) return null;
  const { profile, environment } = input;
  const result = handoffSchema.safeParse({
    version: 1, revision, cityId: profile.cityId, alternativeId: comparison.id, feasibility: comparison.feasibility, baselineMode: profile.transport.mode,
    alternativeMode: replacements[comparison.id], distanceKm: profile.transport.distanceKm ?? null,
    daysPerWeek: profile.transport.daysPerWeek ?? null, occupancy: comparison.id === "carpool" ? occupancy : null,
    environmentalSource: environment?.source ?? null, environmentalFreshness: environment?.freshness ?? "unavailable",
    routineActivityId: profile.routine.find(({ category }) => category === "commute")?.id ?? null,
  });
  return result.success ? result.data : null;
}
