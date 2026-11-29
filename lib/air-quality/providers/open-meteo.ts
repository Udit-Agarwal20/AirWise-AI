import { z } from "zod";
import type { City } from "@/data/cities";
import { pollutantIds, snapshotSchema, type AirSnapshot, type ForecastPoint, type PollutantId } from "../contract";
import { AirQualityError } from "../errors";
import { aqiCategory } from "../standards";

const endpoint = "https://air-quality-api.open-meteo.com/v1/air-quality";
const variables = ["us_aqi", ...pollutantIds] as const;
const variableList = variables.join(",");
const unit = "μg/m³" as const;
const hourlySeconds = 3600;

export const openMeteoProvenance = {
  id: "open-meteo-cams-global", name: "Open-Meteo",
  originalSource: "Copernicus Atmosphere Monitoring Service (CAMS)",
  originalSourceUrl: "https://ads.atmosphere.copernicus.eu/datasets/cams-global-atmospheric-composition-forecasts",
  documentation: "https://open-meteo.com/en/docs/air-quality-api",
  attribution: "Air-quality estimates from Open-Meteo using Copernicus Atmosphere Monitoring Service (CAMS) data, produced by ECMWF.",
  kind: "modeled", model: "CAMS Global Atmospheric Composition Forecasts", resolutionKm: 45, nativeIntervalHours: 3, station: null,
} as const;

const amount = z.number().nonnegative().nullable().optional();
const epoch = z.number().int().min(946684800).max(4102444800);
const currentSchema = z.object({ time: epoch, interval: z.number().int().positive().max(3600),
  us_aqi: amount, pm2_5: amount, pm10: amount, nitrogen_dioxide: amount, sulphur_dioxide: amount, carbon_monoxide: amount, ozone: amount });
const series = z.array(amount.unwrap()).max(168).optional();
const hourlySchema = z.object({ time: z.array(epoch).max(168), us_aqi: series, pm2_5: series, pm10: series,
  nitrogen_dioxide: series, sulphur_dioxide: series, carbon_monoxide: series, ozone: series });
const unitsSchema = z.record(z.string(), z.string());
const providerSchema = z.object({
  latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(),
  timezone: z.enum(["GMT", "UTC", "Etc/GMT", "Etc/UTC"]), utc_offset_seconds: z.literal(0),
  current: currentSchema.optional(), current_units: unitsSchema.optional(), hourly: hourlySchema.optional(), hourly_units: unitsSchema.optional(),
});

function ensureUnits(values: z.infer<typeof currentSchema> | z.infer<typeof hourlySchema>, units?: Record<string, string>) {
  if (!units || units.time !== "unixtime") throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
  for (const key of variables) {
    if (values[key] !== undefined && units[key] !== (key === "us_aqi" ? "USAQI" : unit)) {
      throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
    }
  }
}

function makePoint(time: number, aqi: number | null | undefined, values: (key: PollutantId) => number | null | undefined): ForecastPoint {
  const validAt = new Date(time * 1000).toISOString();
  const pollutants = Object.fromEntries(pollutantIds.map((key) => [key, {
    value: values(key) ?? null, unit, averagingMinutes: null, validAt, sourceId: openMeteoProvenance.id,
  }])) as ForecastPoint["pollutants"];
  return {
    validAt, pollutants,
    aqi: aqi == null ? null : { value: aqi, standard: "US_AQI", category: aqiCategory("US_AQI", aqi),
      methodology: "Open-Meteo reports the maximum of its US AQI pollutant sub-indices." },
  };
}

export function normalizeOpenMeteo(input: unknown, city: City, fetched: number): AirSnapshot {
  const parsed = providerSchema.safeParse(input);
  if (!parsed.success) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
  const { latitude, longitude, current, current_units, hourly, hourly_units } = parsed.data;
  if ((latitude !== undefined && Math.abs(latitude - city.latitude) > 1) ||
      (longitude !== undefined && Math.abs(longitude - city.longitude) > 1)) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
  let points: ForecastPoint[] = [];
  if (hourly) {
    ensureUnits(hourly, hourly_units);
    if (new Set(hourly.time).size !== hourly.time.length || hourly.time.some((value) => value % hourlySeconds !== 0) ||
      variables.some((key) => hourly[key] !== undefined && hourly[key].length !== hourly.time.length)) {
      throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
    }
    points = hourly.time.map((time, index) => makePoint(time, hourly.us_aqi?.[index], (key) => hourly[key]?.[index]))
      .sort((a, b) => a.validAt.localeCompare(b.validAt));
  }
  if (current) {
    ensureUnits(current, current_units);
    if (current_units?.interval !== "seconds") throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
  }
  const check = snapshotSchema.safeParse({
    version: 1,
    location: { cityId: city.id, name: city.name, timeZone: city.timeZone,
      requested: { latitude: city.latitude, longitude: city.longitude },
      grid: latitude !== undefined && longitude !== undefined ? { latitude, longitude } : null },
    source: openMeteoProvenance, fetchedAt: new Date(fetched).toISOString(), issuedAt: null,
    current: current ? { ...makePoint(current.time, current.us_aqi, (key) => current[key]), observedAt: null,
      intervalSeconds: current.interval } : null,
    forecast: { intervalSeconds: hourlySeconds, points },
  });
  if (!check.success) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
  return check.data;
}

function retryAfter(header: string | null, now: number) {
  if (!header) return 60;
  if (/^\d+$/.test(header)) return Math.min(Math.max(1, Number(header)), 2_147_483_647);
  const seconds = Math.ceil((Date.parse(header) - now) / 1000);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 60;
}

async function readPayload(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
  try {
    const decoder = new TextDecoder();
    let size = 0;
    let text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > 256_000) {
        await reader.cancel();
        throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export function createOpenMeteo({
  request = fetch, now = Date.now, timeoutMs = 4500, pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),
}: { request?: typeof fetch; now?: () => number; timeoutMs?: number; pause?: (ms: number) => Promise<unknown> } = {}) {
  async function attempt(url: URL, city: City) {
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const response = await request(url, { signal, cache: "no-store", redirect: "error" });
      if (response.status === 429) throw new AirQualityError("PROVIDER_RATE_LIMITED", retryAfter(response.headers.get("retry-after"), now()));
      if (response.status >= 500) {
        const header = response.headers.get("retry-after");
        throw new AirQualityError("PROVIDER_UNAVAILABLE", header ? retryAfter(header, now()) : undefined, !header);
      }
      if (response.status === 400) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
      if (!response.ok) throw new AirQualityError("PROVIDER_UNAVAILABLE");
      return normalizeOpenMeteo(await readPayload(response), city, now());
    } catch (error) {
      if (error instanceof AirQualityError) throw error;
      if (signal.aborted) throw new AirQualityError("PROVIDER_TIMEOUT");
      if (error instanceof SyntaxError) throw new AirQualityError("INVALID_PROVIDER_RESPONSE");
      throw new AirQualityError("PROVIDER_UNAVAILABLE", undefined, true);
    }
  }
  return async (city: City) => {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      latitude: String(city.latitude), longitude: String(city.longitude), domains: "cams_global",
      current: variableList, hourly: variableList, timezone: "GMT", timeformat: "unixtime", forecast_days: "5",
    }).toString();
    try {
      return await attempt(url, city);
    } catch (error) {
      if (!(error instanceof AirQualityError) || !error.transient) throw error;
      await pause(150);
      return attempt(url, city);
    }
  };
}
