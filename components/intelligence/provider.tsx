"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAirLocation } from "@/components/dashboard/air-location";
import { useProfile } from "@/components/profile/profile-provider";
import { indoorRecommendations, assessmentSchema, type Assessment, type IndoorResult } from "@/lib/indoor/engine";
import { IndoorRepository, indoorStorageKey, updateIndoorAction, type IndoorActions } from "@/lib/indoor/repository";
import { makeHandoff, sustainableComparisons, travelSessionSchema, type Comparison,
  type ImpactHandoff, type TravelSession } from "@/lib/alternatives/engine";
import { assessPlanningEnvironment } from "@/lib/planner/environment";
import type { ActionStatus, PlanEnvironment } from "@/lib/planner/contract";
import type { IndoorId } from "@/data/guidance/indoor-guidance";

type Intelligence = {
  assessment: Assessment;
  setAssessment: (value: Assessment) => void;
  travel: TravelSession;
  setTravel: (value: TravelSession) => void;
  indoor: IndoorResult;
  actions: IndoorActions;
  track: (id: IndoorId, state: ActionStatus) => void;
  resetChecklist: () => void;
  error: string;
  outdoor: PlanEnvironment | null;
  comparisons: Comparison[];
  handoff: ImpactHandoff | null;
  handoffOutdated: boolean;
  now: number;
  setHandoff: (comparison: Comparison, occupancy: number | null) => boolean;
};

const Context = createContext<Intelligence | null>(null);
const store = () => new IndoorRepository(window.localStorage);

export function IntelligenceProvider({ children }: { children: ReactNode }) {
  const { account, record, demo } = useProfile();
  return <IntelligenceSession key={account.status} guest={!demo && account.status === "guest" && !!record}>
    {children}
  </IntelligenceSession>;
}

function IntelligenceSession({ children, guest }: { children: ReactNode; guest: boolean }) {
  const { profile, record } = useProfile();
  const { city, air } = useAirLocation();
  const [now, setNow] = useState(0);
  const [assessment, setAssessment] = useState<Assessment>({});
  const [travel, setTravel] = useState<TravelSession>({});
  const [actions, setActions] = useState<IndoorActions>({});
  const [error, setError] = useState("");
  const [savedHandoff, selectHandoff] = useState<ImpactHandoff | null>(null);
  const [hadProfile, setHadProfile] = useState(!!record);
  if (hadProfile !== !!record) {
    setHadProfile(!!record);
    setAssessment({});
    setTravel({});
    setActions({});
    setError("");
    selectHandoff(null);
  }
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 15_000);
    window.addEventListener("focus", tick);
    return () => { clearInterval(timer); window.removeEventListener("focus", tick); };
  }, []);
  useEffect(() => {
    if (!guest) return;
    const sync = () => {
      try { setActions(store().load()); setError(""); }
      catch { setActions({}); setError("The saved checklist could not be read. You can clear it to start again."); }
    };
    const onStorage = (event: StorageEvent) => { if (event.key === indoorStorageKey || event.key === null) sync(); };
    sync();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [guest]);

  const contextCity = profile?.cityId ?? city?.id;
  const outdoor = contextCity && now ? assessPlanningEnvironment(
    air.state.status === "ready" ? air.state.context : null, contextCity, now, true,
  ) : null;
  const indoor = indoorRecommendations({ assessment, household: profile?.household ?? {}, budget: profile?.budget });
  const inputs = profile ? { profile, options: travel, environment: outdoor, assessment } : null;
  const comparisons = inputs ? sustainableComparisons(inputs) : [];
  const handoff = savedHandoff && savedHandoff.revision === record?.revision &&
    comparisons.some((item) => item.id === savedHandoff.alternativeId && item.impactEligible) ? savedHandoff : null;

  function track(id: IndoorId, state: ActionStatus) {
    if (!indoor.recommendations.some((item) => item.id === id)) return;
    if (!guest) { setActions((previous) => updateIndoorAction(previous, id, state)); return; }
    try { setActions(store().update(id, state)); setError(""); }
    catch { setError("The checklist change could not be saved. Your previous record was kept."); }
  }

  function resetChecklist() {
    try { if (guest) store().clear(); setActions({}); setError(""); }
    catch { setError("The checklist could not be cleared. Check this browser’s storage permissions."); }
  }

  return <Context.Provider value={{
    assessment, setAssessment: (value) => setAssessment(assessmentSchema.parse(value)),
    travel, setTravel: (value) => setTravel(travelSessionSchema.parse(value)), indoor, actions, error, track, resetChecklist,
    outdoor, comparisons, handoff, handoffOutdated: !!savedHandoff && !handoff, now, setHandoff: (comparison, occupancy) => {
      if (!inputs || !record) return false;
      const result = makeHandoff(inputs, comparison, record.revision, occupancy);
      if (!result) return false;
      selectHandoff(result);
      return true;
    },
  }}>{children}</Context.Provider>;
}

export function useIntelligence() {
  const value = useContext(Context);
  if (!value) throw new Error("IntelligenceProvider is required");
  return value;
}
