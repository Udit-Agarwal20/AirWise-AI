"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useIntelligence } from "@/components/intelligence/provider";
import { useProfile } from "@/components/profile/profile-provider";
import { handoffSchema } from "@/lib/alternatives/engine";
import type { Scenario, EmissionOutcome } from "@/lib/impact/contract";
import { estimateEmissions } from "@/lib/impact/emissions";
import { numericInput } from "@/lib/profile/model";

type TripDraft = { mode: NonNullable<Scenario["baseline"]["mode"]> | ""; distance: string; occupancy: string; factor: string };
export type ImpactDraft = {
  baseline: TripDraft; alternative: TripDraft; dayCount: string; journey: NonNullable<Scenario["journey"]> | "";
  replacement: string; period: Scenario["period"]; activeWeeks: string;
};

const Context = createContext<{
  draft: ImpactDraft; update: (change: Partial<ImpactDraft>) => void; calculate: () => void;
  outcome: EmissionOutcome | null;
} | null>(null);
const num = (input: string) => numericInput(input) ?? null;
const readable = (value: number | null | undefined) => value === null || value === undefined ? "" : String(value);
const blank = { mode: "", distance: "", occupancy: "", factor: "" } as const;

export function ImpactProvider({ children }: { children: ReactNode }) {
  const { profile, record } = useProfile();
  const { handoff } = useIntelligence();
  const checked = handoffSchema.safeParse(handoff);
  const validated = checked.success && checked.data.revision === record?.revision ? checked.data : null;
  const revision = record?.revision ?? null;
  const scope = JSON.stringify([revision, validated]);
  const startingDraft: ImpactDraft = {
    baseline: { ...blank, mode: validated?.baselineMode ?? profile?.transport.mode ?? "",
      distance: readable(validated?.distanceKm ?? profile?.transport.distanceKm) },
    alternative: { ...blank, mode: validated?.alternativeMode ?? "", occupancy: readable(validated?.occupancy) },
    dayCount: readable(validated?.daysPerWeek ?? profile?.transport.daysPerWeek),
    journey: "", replacement: "100", period: "week", activeWeeks: "",
  };
  const [state, setState] = useState({ scope, draft: startingDraft, at: null as number | null });
  if (state.scope !== scope) setState({ scope, draft: startingDraft, at: null });
  const { draft, at } = state.scope === scope ? state : { draft: startingDraft, at: null };
  const comparisonId = validated && draft.baseline.mode === validated.baselineMode && draft.alternative.mode === validated.alternativeMode
    ? validated.alternativeId : null;
  const trip = (side: TripDraft) => ({
    mode: side.mode || null, distanceKm: num(side.distance), occupancy: num(side.occupancy), factorId: side.factor || null,
  });
  const input: Scenario = {
    version: 1, baseline: trip(draft.baseline), alternative: trip(draft.alternative),
    journey: draft.journey || null, daysPerWeek: num(draft.dayCount), replacement: num(draft.replacement) ?? Number.NaN,
    period: draft.period, activeWeeks: num(draft.activeWeeks), revision, comparisonId,
  };
  const outcome = at === null ? null : estimateEmissions(input, { now: at, authority: { revision, comparisonId } });
  return <Context.Provider value={{
    draft, outcome, calculate: () => setState({ scope, draft, at: Date.now() }),
    update: (change) => setState({ scope, draft: { ...draft, ...change }, at: at === null ? null : Date.now() }),
  }}>{children}</Context.Provider>;
}

export function useImpact() {
  const value = useContext(Context);
  if (!value) throw Error("ImpactProvider is required");
  return value;
}
