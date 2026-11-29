"use client";

import { useEffect, useState } from "react";
import { nextEnvironmentRecheck } from "@/lib/air-quality/freshness";
import type { CityId } from "@/data/cities";
import { airErrorSchema, environmentalContextSchema, type AirErrorCode, type EnvironmentalContext } from "@/lib/air-quality/contract";

type Result = { status: "ready"; context: EnvironmentalContext }
  | { status: "error"; code: AirErrorCode; message?: string; retryAfterSeconds?: number };
export type AirState = Result | { status: "loading" | "idle" };

export function useAirQuality(cityId: CityId | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{ cityId: CityId; attempt: number; result: Result }>();

  useEffect(() => {
    if (!cityId) return;
    const city = cityId;
    const controller = new AbortController();
    const settle = (result: Result) => {
      if (!controller.signal.aborted) setSettled({ cityId: city, attempt, result });
    };
    async function load() {
      try {
        const response = await fetch(`/api/air-quality?cityId=${encodeURIComponent(city)}`, {
          cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
        });
        if (!response.ok) {
          const error = airErrorSchema.safeParse(await response.json());
          settle({ status: "error", ...(error.success ? error.data.error : { code: "PROVIDER_UNAVAILABLE" }) });
          return;
        }
        const data = environmentalContextSchema.safeParse(await response.json());
        settle(data.success && data.data.location.cityId === city
          ? { status: "ready", context: data.data }
          : { status: "error", code: "INVALID_PROVIDER_RESPONSE" });
      } catch {
        settle({ status: "error", code: "PROVIDER_UNAVAILABLE" });
      }
    }
    void load();
    return () => controller.abort();
  }, [cityId, attempt]);

  function refresh() {
    setAttempt((value) => value + 1);
  }

  const state: AirState = !cityId ? { status: "idle" }
    : settled?.cityId === cityId && settled.attempt === attempt ? settled.result : { status: "loading" };
  const recheckAt = state.status === "ready" ? nextEnvironmentRecheck(state.context) : null;

  useEffect(() => {
    if (recheckAt === null) return;
    const recheck = () => {
      if (document.visibilityState === "visible" && Date.now() >= recheckAt) setAttempt((value) => value + 1);
    };
    const timer = setTimeout(recheck, Math.max(1000, recheckAt - Date.now()));
    document.addEventListener("visibilitychange", recheck);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [recheckAt]);

  return { state, refresh };
}
