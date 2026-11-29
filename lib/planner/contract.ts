import { z } from "zod";
import { guidanceIds, guidanceVersion } from "@/data/guidance/planner-guidance";
import { aqiCategory, aqiStandards } from "@/lib/air-quality/standards";
import { cityIdSchema, locationSchema, maxActivities, profileSchema, routineActivitySchema } from "@/lib/profile/model";

export const rulesVersion = `1.0.0+${guidanceVersion}`;
const instant = z.iso.datetime();
export const localDateSchema = z.iso.date();
const revision = z.uuid();
export const planningProfileSchema = profileSchema.pick({ cityId: true, timeZone: true, routine: true, budget: true }).extend({
  lifestyle: profileSchema.shape.lifestyle.pick({ role: true }),
  transport: profileSchema.shape.transport,
  household: profileSchema.shape.household.pick({ activityFlexibility: true, effort: true }),
});

export const requestSchema = z.discriminatedUnion("scope", [
  z.strictObject({ scope: z.literal("guest"), cityId: cityIdSchema, localDate: localDateSchema,
    revision, profile: planningProfileSchema }),
  z.strictObject({ scope: z.literal("account"), cityId: cityIdSchema, localDate: localDateSchema, revision }),
]);

export const actionStatuses = ["suggested", "accepted", "skipped", "completed"] as const;
export type ActionStatus = typeof actionStatuses[number];

const key = z.string().regex(/^[a-f\d]{16}$/);
const reason = z.enum(["current", "partial", "stale", "unknown", "unavailable", "mismatch", "unsupported-standard", "other-date"]);
const aqi = z.strictObject({ standard: z.enum(aqiStandards), value: z.number().nonnegative(), category: z.string() })
  .refine((value) => aqiCategory(value.standard, value.value) === value.category);

export const environmentSchema = z.strictObject({
  mode: z.enum(["contextual", "limited-context", "general-guidance", "unavailable"]),
  reason, source: z.enum(["modeled", "observed"]).nullable(), sourceName: z.string().max(120).nullable(),
  sourceId: z.string().max(120).nullable(), freshness: z.enum(["current", "stale", "unknown", "unavailable"]),
  completeness: z.enum(["complete", "partial", "unavailable"]), aqi: aqi.nullable(),
  validAt: instant.nullable(), fetchedAt: instant.nullable(), issuedAt: instant.nullable(),
  suitableForSafetyTiming: z.boolean(),
});

const activitySchema = z.strictObject({
  occurrenceId: z.string().max(47), original: routineActivitySchema, startDate: localDateSchema,
  startMinute: z.number().int().min(-1439).max(1439), endMinute: z.number().int().min(1).max(2879),
  phase: z.enum(["elapsed", "in-progress", "upcoming"]), overlaps: z.boolean(),
}).refine(({ startMinute, endMinute, original, occurrenceId, startDate }) =>
  endMinute - startMinute === original.duration && occurrenceId === `${original.id}/${startDate}`);

const actionSchema = z.strictObject({
  id: z.string().max(90), occurrenceId: z.string().max(47), ruleId: z.enum(guidanceIds), status: z.enum(actionStatuses),
});

export const planSchema = z.strictObject({
  schemaVersion: z.literal(1), rulesVersion: z.string().min(1).max(60),
  planId: key, inputFingerprint: key, profileRevision: revision, cityId: cityIdSchema,
  timeZone: locationSchema.shape.timeZone, localDate: localDateSchema, generationDate: localDateSchema,
  generatedAt: instant, environment: environmentSchema,
  activities: z.array(activitySchema).max(maxActivities * 2), actions: z.array(actionSchema).max(maxActivities * 2),
}).superRefine((plan, ctx) => {
  const activities = new Set(plan.activities.map((activity) => activity.occurrenceId));
  const actionOccurrences = new Set(plan.actions.map((action) => action.occurrenceId));
  if (activities.size !== plan.activities.length || actionOccurrences.size !== plan.actions.length
    || !plan.actions.every((item) => activities.has(item.occurrenceId)
      && item.id === `${item.occurrenceId}/${item.ruleId}`)) {
    ctx.addIssue({ code: "custom", message: "Invalid timeline or action identity" });
  }
});

export type PlanningProfile = z.infer<typeof planningProfileSchema>;
export type PlanActivity = z.infer<typeof activitySchema>;
export type DailyPlan = z.infer<typeof planSchema>;
export type PlanEnvironment = z.infer<typeof environmentSchema>;

export function planningProfile(profile: z.infer<typeof profileSchema>): PlanningProfile {
  const { cityId, timeZone, routine, budget, lifestyle, transport, household } = profile;
  return { cityId, timeZone, routine, budget, lifestyle: { role: lifestyle.role }, transport: {
    mode: transport.mode, alternatives: transport.alternatives, flexibility: transport.flexibility,
  }, household: { activityFlexibility: household.activityFlexibility, effort: household.effort } };
}
