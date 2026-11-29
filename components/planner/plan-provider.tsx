"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAirLocation } from "@/components/dashboard/air-location";
import { useProfile } from "@/components/profile/profile-provider";
import { localDate, shiftDate } from "@/lib/planner/activities";
import { planningProfile, planSchema, rulesVersion, type DailyPlan } from "@/lib/planner/contract";
import { assessPlanningEnvironment, environmentIdentity } from "@/lib/planner/environment";
import { addPlan, LocalPlanRepository, planStorageKey } from "@/lib/planner/repository";

const store = () => new LocalPlanRepository(window.localStorage);
type Change = (history: DailyPlan[]) => DailyPlan[];
type Planner = {
  history: DailyPlan[];
  today: string;
  now: number;
  error: string;
  storageError: string;
  busy: boolean;
  mismatch: boolean;
  generate: (date: string) => Promise<void>;
  cancel: () => void;
  update: (change: Change) => void;
  clear: () => void;
  invalidation: (plan: DailyPlan) => string[];
};
const Context = createContext<Planner | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const { account, profile, record, state, demo } = useProfile();
  const { city, air } = useAirLocation();
  const guest = !demo && account.status === "guest";
  const [history, setHistory] = useState<DailyPlan[]>([]);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const today = now ? localDate(now, profile?.timeZone ?? city?.timeZone ?? "Asia/Kolkata") : "";
  const mismatch = !!profile && !!city && city.id !== profile.cityId;
  const revision = record?.revision;
  const cityId = city?.id;

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 15_000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, []);

  useEffect(() => {
    if (!guest) {
      let active = true;
      if (state.status === "ready" && !revision) queueMicrotask(() => { if (active) setHistory([]); });
      return () => { active = false; };
    }
    const load = () => {
      try { setHistory(store().load()); setStorageError(""); }
      catch { setHistory([]); setStorageError("Saved plans could not be read. Clear browser plans to recover from damaged data."); }
    };
    const sync = (event: StorageEvent) => { if (event.key === planStorageKey || event.key === null) load(); };
    load();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [guest, revision, state.status]);

  useLayoutEffect(() => () => {
    request.current?.abort();
  }, [revision, cityId]);

  function cancel() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
  }

  function update(change: Change) {
    if (!guest) { setHistory(change); return; }
    try { setHistory(store().update(change)); setStorageError(""); }
    catch { setStorageError("This change could not be saved in this browser. Your previous saved plans were left in place."); }
  }

  function clear() {
    cancel();
    try {
      if (guest) store().clear();
      setHistory([]);
      setStorageError("");
      setError("");
    } catch { setStorageError("Browser plans could not be erased. Check this site’s storage permissions."); }
  }

  async function generate(date: string) {
    if (!profile || !revision || !cityId || mismatch || (request.current && !request.current.signal.aborted)) return;
    if (account.status !== "guest" && account.status !== "signed-in") return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      if (demo) {
        if (date < shiftDate(today, -31) || date > shiftDate(today, 31)) {
          setError("Choose a planning date within 31 days of today.");
          return;
        }
        const { generatePlan } = await import("@/lib/planner/engine");
        if (controller.signal.aborted) return;
        const plan = generatePlan({ cityId, revision, localDate: date, now: Date.now(), profile: planningProfile(profile),
          environment: air.state.status === "ready" ? air.state.context : null });
        update((latest) => addPlan(latest, plan));
        return;
      }
      const base = { cityId, localDate: date, revision };
      const headers: HeadersInit = { "Content-Type": "application/json" };
      if (account.status === "signed-in") headers["x-airwise-account"] = account.id;
      const response = await fetch("/api/plan", {
        method: "POST", headers, cache: "no-store", signal: controller.signal,
        body: JSON.stringify(account.status === "signed-in" ? { ...base, scope: "account" }
          : { ...base, scope: "guest", profile: planningProfile(profile) }),
      });
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setError(typeof body?.error?.message === "string" ? body.error.message : "Could not generate a plan. Try again.");
        return;
      }
      const plan = planSchema.parse(body);
      if (plan.cityId !== cityId || plan.localDate !== date || plan.profileRevision !== revision) throw new Error("Mismatched plan");
      update((latest) => addPlan(latest, plan));
    } catch {
      if (!controller.signal.aborted) setError("Could not generate a plan. Check your connection and try again.");
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

  function invalidation(plan: DailyPlan) {
    const reasons: string[] = [];
    if (mismatch || profile?.cityId !== plan.cityId) reasons.push("The selected city changed.");
    if (revision !== plan.profileRevision) reasons.push("Your saved profile or routine changed.");
    if (today && today !== plan.generationDate) reasons.push("The local date changed.");
    if (plan.rulesVersion !== rulesVersion) reasons.push("The planning guidance changed.");
    const publicAir = air.state.status === "ready" ? air.state.context : null;
    if (now && air.state.status !== "loading" && !mismatch && cityId === plan.cityId
      && environmentIdentity(plan.environment) !== environmentIdentity(assessPlanningEnvironment(publicAir, cityId, now, today === plan.localDate))) {
      reasons.push("Air-quality evidence changed or expired.");
    }
    return reasons;
  }

  return <Context.Provider value={{ history, today, now, busy, error, storageError, mismatch, generate, cancel, update, clear, invalidation }}>
    {children}
  </Context.Provider>;
}

export function useDailyPlan() {
  const value = useContext(Context);
  if (!value) throw new Error("PlanProvider is required");
  return value;
}
