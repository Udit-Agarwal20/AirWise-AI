import { findCity, type CityId } from "@/data/cities";
import { assessEnvironment } from "@/lib/air-quality/freshness";
import { normalizeOpenMeteo } from "@/lib/air-quality/providers/open-meteo";

// Synthetic concentrations using the shape, units and cadence seen in the four real samples.
export const fixtureNow = Date.parse("2026-11-29T04:20:00Z");

export function providerFixture(id: CityId = "delhi", now = fixtureNow) {
  const city = findCity(id)!;
  const currentTime = Math.floor(now / 3600_000) * 3600;
  const value = id === "delhi" ? 84.2 : 22.4;
  const data = { us_aqi: id === "delhi" ? 170 : 65, pm2_5: value, pm10: value + 21,
    nitrogen_dioxide: 19.2, sulphur_dioxide: 0, carbon_monoxide: 830, ozone: 41.2 };
  const units = { time: "unixtime", us_aqi: "USAQI", pm2_5: "μg/m³", pm10: "μg/m³",
    nitrogen_dioxide: "μg/m³", sulphur_dioxide: "μg/m³", carbon_monoxide: "μg/m³", ozone: "μg/m³" };
  const times = Array.from({ length: 60 }, (_, i) => currentTime + i * 3600);
  const variation = () => times.map((_, i): number | null => i === 4 ? null : value + Math.round(Math.sin(i / 4) * 12));
  return {
    latitude: city.latitude, longitude: city.longitude, timezone: "GMT", utc_offset_seconds: 0,
    current: { time: currentTime, interval: 3600, ...data },
    current_units: { ...units, interval: "seconds" },
    hourly: { time: times, us_aqi: times.map(() => data.us_aqi), pm2_5: variation(), pm10: variation().map((item) => item === null ? null : item + 21),
      nitrogen_dioxide: times.map(() => 19), sulphur_dioxide: times.map(() => 0),
      carbon_monoxide: times.map(() => 830), ozone: times.map(() => 41) },
    hourly_units: units,
  };
}

export function snapshotFixture(id: CityId = "delhi", now = fixtureNow) {
  return normalizeOpenMeteo(providerFixture(id, now), findCity(id)!, now);
}

export function contextFixture(id: CityId = "delhi", now = fixtureNow) {
  return assessEnvironment(snapshotFixture(id, now), now, now + 30 * 60_000, "live")!;
}
