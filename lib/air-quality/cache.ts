import type { City } from "@/data/cities";
import { snapshotSchema, type AirSnapshot, type EnvironmentalContext } from "./contract";
import { AirQualityError } from "./errors";
import { assessEnvironment } from "./freshness";

type Cached = { snapshot: AirSnapshot; expires: number };
type Pause = { until: number; error: AirQualityError };
type Provider = (city: City) => Promise<AirSnapshot>;

export function createAirQualityService({
  provider, now = Date.now, ttlMs = 30 * 60_000, capacity = 24,
}: { provider: Provider; now?: () => number; ttlMs?: number; capacity?: number }) {
  const cache = new Map<string, Cached>();
  const cooldowns = new Map<string, Pause>();
  const inflight = new Map<string, Promise<EnvironmentalContext>>();
  let sharedThrottle: Pause | undefined;

  function keep<T>(map: Map<string, T>, key: string, value: T) {
    map.delete(key);
    map.set(key, value);
    if (map.size > capacity) map.delete(map.keys().next().value!);
  }

  function fallback(entry: Cached | undefined, pause: Pause) {
    const value = entry && assessEnvironment(entry.snapshot, now(), entry.expires, "fallback", pause.error.code);
    if (value) return value;
    const seconds = pause.error.retryAfterSeconds === undefined ? undefined : Math.max(1, Math.ceil((pause.until - now()) / 1000));
    throw new AirQualityError(pause.error.code, seconds);
  }

  async function refresh(city: City, key: string, previous: Cached | undefined) {
    try {
      const received = snapshotSchema.safeParse(await provider(city));
      if (!received.success || received.data.location.cityId !== city.id) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
      const snapshot = received.data;
      const expires = now() + ttlMs;
      const context = assessEnvironment(snapshot, now(), expires, "live");
      if (!context) throw new AirQualityError("ENVIRONMENTAL_DATA_UNAVAILABLE");
      keep(cache, key, { snapshot, expires });
      cooldowns.delete(key);
      return context;
    } catch (error) {
      const failure = error instanceof AirQualityError ? error : new AirQualityError("PROVIDER_UNAVAILABLE");
      const pause = { until: now() + (failure.retryAfterSeconds ?? 60) * 1000, error: failure };
      if (failure.code === "PROVIDER_RATE_LIMITED" || failure.retryAfterSeconds !== undefined) {
        if (!sharedThrottle || sharedThrottle.until < pause.until) sharedThrottle = pause;
      }
      keep(cooldowns, key, pause);
      return fallback(previous, pause);
    }
  }

  return {
    async get(city: City) {
      const key = `open-meteo/cams-global/modeled/v1/5-days/${city.id}`;
      const entry = cache.get(key);
      const time = now();
      if (entry) {
        keep(cache, key, entry);
        if (entry.expires > time) {
          const value = assessEnvironment(entry.snapshot, time, entry.expires, "cache");
          if (value) return value;
        }
      }
      const pending = inflight.get(key);
      if (pending) return pending;
      const pause = sharedThrottle && sharedThrottle.until > time ? sharedThrottle : cooldowns.get(key);
      if (pause && pause.until > time) return fallback(entry, pause);
      const task = refresh(city, key, entry).finally(() => inflight.delete(key));
      inflight.set(key, task);
      return task;
    },
  };
}
