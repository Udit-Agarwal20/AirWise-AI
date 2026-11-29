"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useProfile } from "@/components/profile/profile-provider";
import { useAirLocation } from "@/components/dashboard/air-location";
import { useDailyPlan } from "@/components/planner/plan-provider";
import { useIntelligence } from "@/components/intelligence/provider";
import { useImpact } from "@/components/impact/provider";
import { buildContext, type ContextInput } from "@/lib/ai/context";
import { renderAnswer } from "@/lib/ai/grounding";
import { routeQuestion } from "@/lib/ai/intent";
import { topics, type AssistantAnswer, type Intent, type Topic } from "@/lib/ai/contract";
import { assessPlanningEnvironment, environmentIdentity } from "@/lib/planner/environment";

type Turn = { id: number; question: string; answer: AssistantAnswer };
export type SelectionContext = Pick<ContextInput, "plan" | "review" | "actionId" | "indoorId" | "alternativeId">;
const Context = createContext<{
  scope: string; ownerScope: string; turns: Turn[]; city: string; waiting: boolean;
  ask: (topic: Topic, question?: string) => void; clear: () => void;
  explain: (intent: Intent, choice?: SelectionContext) => AssistantAnswer;
  refresh: () => void;
} | null>(null);

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { account, record, city: saved } = useProfile();
  const { city, air } = useAirLocation();
  const { history, today, invalidation, now } = useDailyPlan();
  const { indoor, comparisons } = useIntelligence();
  const { outcome } = useImpact();
  const activeCity = city ?? saved;
  const weather = air.state.status === "ready" ? air.state.context : null;
  const plan = history.find(({ localDate }) => localDate === today);
  const review = plan ? invalidation(plan).length > 0 : false;
  const revision = record?.revision;
  const condition = activeCity ? assessPlanningEnvironment(weather, activeCity.id, now, true) : null;
  const scope = JSON.stringify([account.status, revision, activeCity?.id, city?.id, weather?.fetchedAt,
    condition && environmentIdentity(condition), plan?.planId, review, indoor, comparisons, outcome]);
  const ownerScope = JSON.stringify([account.status, revision]);
  const [state, setState] = useState<{ scope: string; turns: Turn[]; sequence: number }>({ scope, turns: [], sequence: 0 });
  if (state.scope !== scope) setState({ scope, turns: [], sequence: state.sequence });
  const turns = state.scope === scope ? state.turns : [];
  const comparisonContext = activeCity?.id === saved?.id ? comparisons : undefined;
  const explain = (intent: Intent, choice: SelectionContext = {}) => renderAnswer(buildContext(intent, {
    cityId: activeCity?.id, weather, now, revision, plan, review, indoor, comparisons: comparisonContext, impact: outcome, ...choice,
  }));
  function ask(topic: Topic, question?: string) {
    const route = question ? routeQuestion(question) : { intent: topic };
    const answer = renderAnswer(buildContext(route.intent, {
      cityId: activeCity?.id, weather, now, revision, plan, review, indoor, comparisons: comparisonContext, impact: outcome, emergency: route.emergency,
    }));
    const turn = { id: state.sequence + 1, question: question || topics[topic], answer };
    setState({ scope, sequence: turn.id, turns: [...turns.slice(-11), turn] });
  }
  return <Context.Provider value={{ scope, ownerScope, turns, city: activeCity?.name ?? "No city selected", waiting: air.state.status === "loading",
    ask, clear: () => setState({ scope, turns: [], sequence: state.sequence }), explain, refresh: air.refresh }}>
    {children}
  </Context.Provider>;
}

export function useAssistant() { return useContext(Context); }
