"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { MapPin, RefreshCw } from "lucide-react";
import { cities, findCity } from "@/data/cities";
import { pollutantIds, pollutantLabels, type EnvironmentalContext } from "@/lib/air-quality/contract";
import { airErrors } from "@/lib/air-quality/errors";
import { localTime } from "@/lib/air-quality/freshness";
import { useProfile } from "@/components/profile/profile-provider";
import { AirOverview } from "./air-overview";
import { ForecastChart } from "./forecast-chart";
import { useAirLocation } from "./air-location";

const pollutantExplanations = {
  pm2_5: "Particles 2.5 micrometres or smaller. This is an outdoor concentration, not personal exposure.",
  pm10: "Particles 10 micrometres or smaller, including the PM2.5 size range.",
  nitrogen_dioxide: "A gas from combustion sources, including vehicle exhaust.",
  sulphur_dioxide: "A gas released when fuels containing sulfur are burned.",
  carbon_monoxide: "Outdoor model output. It does not detect an indoor carbon monoxide emergency.",
  ozone: "Ground-level ozone can form through reactions involving sunlight and other pollutants.",
};

const pollutantDescriptions = {
  pm2_5: "Fine airborne particles", pm10: "Coarser airborne particles",
  nitrogen_dioxide: "NO₂", sulphur_dioxide: "SO₂", carbon_monoxide: "CO", ozone: "O₃",
};

function Pollutants({ context }: { context: EnvironmentalContext }) {
  return (
    <section className="air-pollutants" aria-labelledby="pollutants-heading">
      <div className="air-section-heading">
        <h2 id="pollutants-heading">Pollutant concentrations</h2>
        <p>{context.source.kind === "modeled" ? "Near-surface model values" : "Station measurements"}</p>
      </div>
      <dl className="air-pollutant-grid">
        {pollutantIds.map((id) => {
          const data = context.current?.pollutants[id];
          return <div className="air-pollutant" key={id}>
            <dt>{pollutantLabels[id]} <small>{pollutantDescriptions[id]}</small></dt>
            <dd>{data?.value == null ? <span className="air-no-value">Unavailable</span>
              : <><strong>{new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(data.value)}</strong> <span>{data.unit}</span></>}
              <details><summary aria-label={`About ${pollutantLabels[id]}`}>About</summary><p>{pollutantExplanations[id]}</p></details>
            </dd>
          </div>;
        })}
      </dl>
    </section>
  );
}

export function AirQualityDashboard({ dailyBrief }: { dailyBrief?: ReactNode }) {
  const { city, saved, select, air: { state, refresh } } = useAirLocation();
  const { city: profileCity } = useProfile();
  const data = state.status === "ready" ? state.context : undefined;

  return (
    <section className="air-workspace" aria-label="Outdoor air quality">
      <div className="air-location-bar">
        <div className="air-location">
          <span className="icon-tile"><MapPin size={19} aria-hidden="true" /></span>
          {saved && city ? <div><strong>{city.name}</strong><span>{city.region} · {city.timeZone}</span></div>
            : <div><label htmlFor="preview-city">Preview a city</label>
              <select id="preview-city" value={city?.id ?? ""} onChange={({ target }) => select(findCity(target.value)?.id)}>
                <option value="">Select a supported city</option>
                {cities.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select></div>}
        </div>
        <div className="air-location-actions">
          {saved && <Link href="/settings#location" className="text-link">Change saved city</Link>}
          {saved && <details className="air-preview"><summary>Preview another city</summary>
            <label>Select preview city
              <select value="" onChange={({ target }) => select(findCity(target.value)?.id)}>
                <option value="">Choose a city</option>
                {cities.filter(({ id }) => id !== profileCity?.id).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </details>}
          {!saved && profileCity && <button type="button" className="outline-button" onClick={() => select(undefined)}>Use saved city</button>}
          {city && <button className="outline-button" type="button" disabled={state.status === "loading"} onClick={refresh}>
            <RefreshCw size={15} aria-hidden="true" /> Check for updates
          </button>}
        </div>
      </div>
      <div className="air-lead">
      <AirOverview city={city} state={state} />
      <div className="air-intelligence">
      {state.status === "loading" && <p className="air-message" role="status">Loading outdoor air quality for {city?.name}…</p>}
      {state.status === "error" && <div className="air-message air-warning" role="alert">
        <p>{airErrors[state.code].message}</p>
        {state.retryAfterSeconds && <p>Try again in about {state.retryAfterSeconds} seconds.</p>}
      </div>}
      {data?.quality.freshness === "stale" && <p role="status" className="air-message air-warning">
        Showing the last available data. It may no longer reflect current conditions.
      </p>}
      {data?.quality.freshness === "unknown" && <p role="status" className="air-message">
        Current freshness is unknown. The available forecast is shown separately.
      </p>}
      {data?.quality.completeness === "partial" && <p role="status" className="air-message">Some readings or forecast hours are unavailable.</p>}
      {dailyBrief}
      </div>
      </div>
      <div className="air-analysis" data-has-pollutants={!!data}>
        <ForecastChart key={city?.id ?? "idle"} context={data} loading={state.status === "loading"} />
        {data && <Pollutants context={data} />}
      </div>
      {data && <div className="air-provenance">
        <p><strong>Data and attribution</strong> <a href={data.source.documentation}>{data.source.name}</a> with{" "}
          <a href={data.source.originalSourceUrl}>{data.source.originalSource}</a>{data.source.kind === "modeled" ? ", produced by ECMWF." : "."}</p>
        <p>{data.source.kind === "modeled" && `Regional model grid approximately ${data.source.resolutionKm} km. `}
          Retrieved <time dateTime={data.fetchedAt}>{localTime(data.fetchedAt, data.location.timeZone)}</time>.
          {data.source.kind === "modeled" && (data.issuedAt ? ` Model issued ${localTime(data.issuedAt, data.location.timeZone)}.` : " Model issuance time is unavailable.")}</p>
      </div>}
    </section>
  );
}
