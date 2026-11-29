import { z } from "zod";
import { cityIdSchema } from "@/lib/profile/model";
import { expandRoutine, localDate, shiftDate } from "./activities";
import { rulesVersion, planSchema, planningProfileSchema, localDateSchema, type DailyPlan } from "./contract";
import { assessPlanningEnvironment, environmentIdentity } from "./environment";
import { eligibleRules, evaluateRule, rules } from "./rules";

const inputSchema = z.strictObject({
  profile: planningProfileSchema, revision: z.uuid(), cityId: cityIdSchema,
  localDate: localDateSchema, now: z.number().int().min(0).max(253402214399999),
  environment: z.unknown(),
});
type Input = z.infer<typeof inputSchema>;

function canonical(value: unknown): string {
  return JSON.stringify(value, (_, item: unknown) => {
    if (item === null || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.entries(item).sort(([left], [right]) => left.localeCompare(right)));
  });
}

function stableKey(value: unknown) {
  // A scoped change detector. It is not an account identifier or a security boundary.
  const serialized = canonical(value);
  let left = 2166136261, right = 5381;
  for (let index = 0; index < serialized.length; index++) {
    const char = serialized.charCodeAt(index);
    left = Math.imul(left ^ char, 16777619);
    right = Math.imul(right, 33) ^ char;
  }
  return [left, right].map((item) => (item >>> 0).toString(16).padStart(8, "0")).join("");
}

export function planIngredients(input: Input) {
  const { profile, revision, cityId, now } = input;
  const today = localDate(now, profile.timeZone);
  if (cityId !== profile.cityId) throw new PlanError("CITY_MISMATCH");
  if (input.localDate < shiftDate(today, -31) || input.localDate > shiftDate(today, 31)) throw new PlanError("INVALID_DATE");
  const environment = assessPlanningEnvironment(input.environment, cityId, now, today === input.localDate);
  if (environment.reason === "mismatch") throw new PlanError("CITY_MISMATCH");
  const activities = expandRoutine(profile.routine, input.localDate, profile.timeZone, now);
  const inputFingerprint = stableKey([revision, profile, input.localDate, rulesVersion, environmentIdentity(environment),
    activities.map(({ phase }) => phase)]);
  return { today, environment, activities, inputFingerprint };
}

export class PlanError extends Error {
  constructor(readonly code: "CITY_MISMATCH" | "INVALID_DATE" | "INVALID_PLAN") {
    super(code);
  }
}

export function generatePlan(raw: unknown): DailyPlan {
  const input = inputSchema.parse(raw);
  const { today, environment, activities, inputFingerprint } = planIngredients(input);
  const plan: DailyPlan = {
    schemaVersion: 1, rulesVersion, planId: inputFingerprint, inputFingerprint, profileRevision: input.revision,
    cityId: input.cityId, timeZone: input.profile.timeZone, localDate: input.localDate, generationDate: today,
    generatedAt: new Date(input.now).toISOString(), environment, activities,
    actions: activities.flatMap((activity) => {
      const rule = eligibleRules({ activity, activities, environment, profile: input.profile })[0];
      return rule ? [{ id: `${activity.occurrenceId}/${rule.id}`, occurrenceId: activity.occurrenceId,
        ruleId: rule.id, status: "suggested" }] : [];
    }),
  };
  if (!validatePlan(plan, input)) throw new PlanError("INVALID_PLAN");
  return plan;
}

export function validatePlan(raw: unknown, input: Input) {
  const validated = planSchema.safeParse(raw);
  if (!validated.success) return false;
  const plan = validated.data;
  const expected = planIngredients(input);
  if (plan.cityId !== input.cityId || plan.localDate !== input.localDate || plan.rulesVersion !== rulesVersion
    || plan.generatedAt !== new Date(input.now).toISOString() || plan.generationDate !== expected.today
    || plan.timeZone !== input.profile.timeZone || plan.profileRevision !== input.revision
    || plan.planId !== expected.inputFingerprint || plan.inputFingerprint !== expected.inputFingerprint
    || canonical(expected.activities) !== canonical(plan.activities)
    || canonical(expected.environment) !== canonical(plan.environment)) return false;
  return plan.actions.every((action) => {
    const activity = expected.activities.find((item) => item.occurrenceId === action.occurrenceId);
    const rule = rules.find((item) => item.id === action.ruleId);
    return !!activity && !!rule && action.status === "suggested"
      && !evaluateRule(rule, { activity, activities: expected.activities, environment: expected.environment, profile: input.profile });
  });
}
