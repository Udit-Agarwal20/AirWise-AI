import { z } from "zod";
import { indoorIds } from "@/data/guidance/indoor-guidance";
import { actionStatuses, type ActionStatus } from "@/lib/planner/contract";
import type { IndoorId } from "@/data/guidance/indoor-guidance";

export const indoorStorageKey = "airwise-ai:indoor-checklist";
const envelope = z.strictObject({ version: z.literal(1), actions: z.partialRecord(z.enum(indoorIds), z.enum(actionStatuses)) });
export type IndoorActions = z.infer<typeof envelope>["actions"];

export function updateIndoorAction(actions: IndoorActions, id: IndoorId, state: ActionStatus): IndoorActions {
  const previous = actions[id] ?? "suggested";
  if (state === previous || (state === "completed" && previous !== "accepted")) return actions;
  return { ...actions, [id]: state };
}

export class IndoorRepository {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem">) {}
  load(): IndoorActions {
    const data = this.storage.getItem(indoorStorageKey);
    return data === null ? {} : envelope.parse(JSON.parse(data)).actions;
  }
  update(id: IndoorId, state: ActionStatus) {
    const previous = this.load();
    const next = updateIndoorAction(previous, id, state);
    if (next !== previous) this.storage.setItem(indoorStorageKey, JSON.stringify(envelope.parse({ version: 1, actions: next })));
    return next;
  }
  clear() { this.storage.removeItem(indoorStorageKey); }
}
