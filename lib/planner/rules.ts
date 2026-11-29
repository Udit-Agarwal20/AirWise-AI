import { guidance, type GuidanceId } from "@/data/guidance/planner-guidance";
import type { Category } from "@/lib/profile/model";
import type { PlanActivity, PlanEnvironment, PlanningProfile } from "./contract";
import { elevated } from "./environment";

export type RuleContext = {
  activity: PlanActivity;
  activities: readonly PlanActivity[];
  profile: PlanningProfile;
  environment: PlanEnvironment;
};

type Rule = {
  id: GuidanceId;
  priority: number;
  cost: "free" | "conditional";
  precondition: (context: RuleContext) => string | undefined;
};

function flexibleErrand({ original, overlaps, phase }: PlanActivity) {
  return original.schedule === "flexible" && !original.constraint && !overlaps && phase === "upcoming"
    && (original.category === "errands" || original.category === "shopping");
}

export const rules: readonly Rule[] = [
  { id: "indoor-exercise", priority: 10, cost: "free", precondition: ({ activity }) =>
    activity.original.setting !== "outdoor" ? "Requires outdoor exercise" : undefined },
  { id: "lighter-activity", priority: 20, cost: "free", precondition: ({ activity }) =>
    activity.original.setting !== "outdoor" ? "Requires outdoor exercise" : undefined },
  { id: "occupational-break", priority: 10, cost: "free", precondition: ({ activity, profile }) =>
    activity.original.setting !== "outdoor" || profile.lifestyle.role !== "outdoor" ? "Requires an outdoor worker and outdoor work" : undefined },
  { id: "commitment-wait", priority: 20, cost: "free", precondition: ({ activity, profile }) =>
    activity.original.schedule !== "fixed" || (activity.original.category === "work"
      && activity.original.setting === "indoor" && profile.lifestyle.role === "remote")
      ? "Requires a fixed commitment with a potential outdoor wait" : undefined },
  { id: "trip-option", priority: 20, cost: "conditional", precondition: ({ profile }) =>
    (profile.transport.mode !== "car" && profile.transport.mode !== "motorcycle")
      || profile.transport.alternatives !== "yes" || !["some", "flexible"].includes(profile.transport.flexibility ?? "")
      ? "Requires a private vehicle, an available alternative and explicit flexibility" : undefined },
  { id: "avoid-idling", priority: 30, cost: "free", precondition: ({ profile }) =>
    profile.transport.mode !== "car" ? "Requires a private car" : undefined },
  { id: "combine-errands", priority: 20, cost: "free", precondition: ({ activities, activity, profile }) =>
    profile.household.activityFlexibility === "fixed" || !flexibleErrand(activity)
      || activities.filter(flexibleErrand).length < 2
      || activities.find(flexibleErrand)?.occurrenceId !== activity.occurrenceId
      ? "Requires the first of at least two unconstrained flexible errands" : undefined },
  { id: "avoid-optional-smoke", priority: 20, cost: "free", precondition: ({ activity }) =>
    activity.original.setting !== "indoor" ? "Requires indoor cooking" : undefined },
];

export function evaluateRule(rule: Rule, context: RuleContext) {
  const { activity, profile, environment } = context;
  const entry = guidance[rule.id];
  const categories: readonly Category[] = entry.activities;
  if (!categories.includes(activity.original.category)) return "Activity category does not match";
  if (activity.original.constraint) return "A saved restriction requires user interpretation";
  if (activity.phase === "elapsed") return "Activity already elapsed";
  if (environment.mode === "unavailable") return "Location evidence does not match";
  if (entry.evidence === "elevated" && !elevated(environment)) return "Current elevated evidence is unavailable";
  if (entry.category !== "support" &&
    (activity.overlaps || activity.original.schedule === "fixed" || activity.phase !== "upcoming"
      || profile.household.activityFlexibility === "fixed")) {
    return "Original commitment, overlap or flexibility restriction";
  }
  if (rule.cost === "conditional" && (profile.budget === "free" || profile.household.effort === "minimal")) {
    return "Unverified cost or effort exceeds preference";
  }
  return rule.precondition(context);
}

export function eligibleRules(context: RuleContext) {
  return rules.filter((rule) => !evaluateRule(rule, context))
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
}
