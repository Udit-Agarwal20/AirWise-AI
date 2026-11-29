import { z } from "zod";
import { planSchema, type ActionStatus, type DailyPlan } from "./contract";

export const planStorageKey = "airwise-ai:guest-plans";
const historyLimit = 7;
const envelope = z.strictObject({ version: z.literal(1), plans: z.array(planSchema).max(historyLimit) })
  .refine(({ plans }) => new Set(plans.map(({ planId }) => planId)).size === plans.length);

export function addPlan(history: DailyPlan[], generated: DailyPlan) {
  const previous = history.filter((plan) => plan.cityId === generated.cityId && plan.localDate === generated.localDate
    && plan.timeZone === generated.timeZone && plan.rulesVersion === generated.rulesVersion);
  const actions = generated.actions.map((action) => {
    const original = generated.activities.find(({ occurrenceId }) => occurrenceId === action.occurrenceId)?.original;
    for (const plan of previous) {
      const older = plan.actions.find(({ id }) => id === action.id);
      const olderOriginal = plan.activities.find(({ occurrenceId }) => occurrenceId === action.occurrenceId)?.original;
      if (older && JSON.stringify(olderOriginal) === JSON.stringify(original)) return { ...action, status: older.status };
    }
    return action;
  });
  return [{ ...generated, actions }, ...history.filter(({ planId }) => planId !== generated.planId)].slice(0, historyLimit);
}

export function setPlanStatus(history: DailyPlan[], planId: string, actionId: string, status: ActionStatus) {
  const plan = history.find((item) => item.planId === planId);
  const action = plan?.actions.find((item) => item.id === actionId);
  if (!action || action.status === status || (status === "completed" && action.status !== "accepted")) return history;
  return history.map((item) => item.planId !== planId ? item : {
    ...item, actions: item.actions.map((item) => item.id === actionId ? { ...item, status } : item),
  });
}

export class LocalPlanRepository {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem">) {}

  load() {
    const value = this.storage.getItem(planStorageKey);
    return value === null ? [] : envelope.parse(JSON.parse(value)).plans;
  }

  update(change: (latest: DailyPlan[]) => DailyPlan[]) {
    const latest = this.load();
    const plans = change(latest);
    if (plans !== latest) this.storage.setItem(planStorageKey, JSON.stringify(envelope.parse({ version: 1, plans })));
    return plans;
  }

  clear() { this.storage.removeItem(planStorageKey); }
}
