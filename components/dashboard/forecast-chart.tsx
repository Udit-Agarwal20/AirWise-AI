"use client";

import { useId, useState } from "react";
import { Wind } from "lucide-react";
import { EmptyState, Panel } from "@/components/page-elements";
import { localTime } from "@/lib/air-quality/freshness";
import { pollutantLabels, type EnvironmentalContext, type ForecastPoint } from "@/lib/air-quality/contract";

const viewWidth = 640;
const viewHeight = 180;
type Particle = "pm2_5" | "pm10";

function trace(points: ForecastPoint[], particle: Particle, start: number, end: number, step: number, maximum: number) {
  let previous: number | null = null;
  return points.flatMap((point) => {
    const value = point.pollutants[particle].value;
    if (value === null) {
      previous = null;
      return [];
    }
    const stamp = Date.parse(point.validAt);
    const x = ((stamp - start) / (end - start)) * viewWidth;
    const y = viewHeight - (value / maximum) * viewHeight;
    const drawing = previous !== null && stamp - previous === step ? "L" : "M";
    previous = stamp;
    return [{ x, y, command: `${drawing}${x.toFixed(2)},${y.toFixed(2)}` }];
  });
}

export function ForecastChart({ context, loading = false }: { context?: EnvironmentalContext; loading?: boolean }) {
  const inspectorId = useId();
  const pointList = context?.forecast.points ?? [];
  const [selectedParticle, setParticle] = useState<Particle>();
  const pm25Available = pointList.some((point) => point.pollutants.pm2_5.value !== null);
  const hasForecast = pm25Available || pointList.some((point) => point.pollutants.pm10.value !== null);
  const particle = selectedParticle ?? (pm25Available ? "pm2_5" : "pm10");
  const [extended, setExtended] = useState(false);
  const [inspection, inspect] = useState(0);
  const start = context ? Date.parse(context.assessedAt) : 0;
  const firstDayEnd = start + 24 * 3600_000;
  const lastPoint = pointList.at(-1);
  const extendedAvailable = !!lastPoint && pointList.some((point) => Date.parse(point.validAt) > firstDayEnd &&
    (point.pollutants.pm2_5.value !== null || point.pollutants.pm10.value !== null));
  const end = extended && extendedAvailable && lastPoint ? Date.parse(lastPoint.validAt) : firstDayEnd;
  const points = pointList.filter((item) => Date.parse(item.validAt) <= end);
  const inspectedIndex = Math.min(inspection, Math.max(0, points.length - 1));
  const inspected = points[inspectedIndex];
  const concentration = inspected?.pollutants[particle].value ?? null;
  const inspectionText = inspected && context
    ? `${localTime(inspected.validAt, context.location.timeZone, true)} · ${concentration === null ? "Unavailable" : `${concentration} μg/m³`}`
    : "";
  const values = points.flatMap((item) => {
    const value = item.pollutants[particle].value;
    return value === null ? [] : [value];
  });
  const max = Math.max(...values, 0);
  const tick = Math.max(1, Math.ceil(max / 4));
  const maximum = tick * 4;
  const plot = trace(points, particle, start, end, (context?.forecast.intervalSeconds ?? 3600) * 1000, maximum);

  return (
    <Panel title="Air-quality outlook" description="Modeled particulate forecast" icon={Wind}>
      {loading && <p role="status">Loading forecast…</p>}
      {!loading && (!context || !hasForecast) && <EmptyState icon={Wind} title="No forecast available"
        description="A forecast will appear when the provider has usable data for this city." />}
      {context && hasForecast && (
        <div className="forecast-content">
          <div className="forecast-controls">
            <div className="air-toggle" role="group" aria-label="Forecast pollutant">
              {(["pm2_5", "pm10"] as const).map((id) => <button key={id} type="button" aria-pressed={id === particle}
                onClick={() => setParticle(id)}>{pollutantLabels[id]}</button>)}
            </div>
            {extendedAvailable && <div className="air-toggle" role="group" aria-label="Forecast range">
              <button type="button" aria-pressed={!extended} onClick={() => setExtended(false)}>Next 24 hours</button>
              <button type="button" aria-pressed={extended} onClick={() => setExtended(true)}>Extended</button>
            </div>}
          </div>
          {context.quality.freshness === "stale" && <p className="forecast-note">Last available forecast. These estimates may differ from current conditions.</p>}
          {values.length === 0 ? <p role="status">No {pollutantLabels[particle]} forecast values are available for this period.</p> : (
            <figure className="forecast-figure">
              <figcaption>{pollutantLabels[particle]} concentration <span>μg/m³</span></figcaption>
              <div className="forecast-plot">
                <div className="forecast-scale" aria-hidden="true">{[4, 3, 2, 1, 0].map((value) => <span key={value}>{value * tick}</span>)}</div>
                <svg className="forecast-svg" onPointerDown={(event) => {
                  const bounds = event.currentTarget.getBoundingClientRect();
                  if (!bounds.width || !points.length) return;
                  const requested = start + (event.clientX - bounds.left) / bounds.width * (end - start);
                  const nearest = points.reduce((best, point, index) => Math.abs(Date.parse(point.validAt) - requested)
                    < Math.abs(Date.parse(points[best].validAt) - requested) ? index : best, 0);
                  inspect(nearest);
                }} viewBox={`0 0 ${viewWidth} ${viewHeight}`} preserveAspectRatio="none" aria-hidden="true">
                  {[0, 45, 90, 135, 180].map((y) => <line key={y} x1="0" x2={viewWidth} y1={y} y2={y} className="forecast-grid-line" />)}
                  <line x1="1" x2="1" y1="0" y2={viewHeight} className="forecast-now-line" />
                  {inspected && <line x1={((Date.parse(inspected.validAt)-start)/(end-start))*viewWidth}
                    x2={((Date.parse(inspected.validAt)-start)/(end-start))*viewWidth} y1="0" y2={viewHeight} className="forecast-crosshair" />}
                  <path d={plot.map(({ command }) => command).join(" ")} className="forecast-trace" />
                  {plot.map(({ x, y }) => <circle key={x} cx={x} cy={y} r="2.05" className="forecast-dot" />)}
                </svg>
              </div>
              <div className="forecast-time-axis" aria-hidden="true">
                <span>Now</span>
                <span>{localTime(new Date((start + end) / 2).toISOString(), context.location.timeZone, true)}</span>
                <span>{localTime(new Date(end).toISOString(), context.location.timeZone, true)}</span>
              </div>
              {inspected && <div className="forecast-inspection">
                <label htmlFor={inspectorId}>Inspect forecast time</label><output htmlFor={inspectorId}>{inspectionText}</output>
                <input id={inspectorId} type="range" min={0} max={Math.max(0, points.length-1)} value={inspectedIndex} aria-valuetext={inspectionText}
                  onChange={(event) => inspect(event.currentTarget.valueAsNumber)} />
              </div>}
              <p className="forecast-note">City local time · Hourly model output · Gaps are missing values</p>
            </figure>
          )}
          <details className="forecast-table">
            <summary>View forecast values</summary>
            <table>
              <caption>Modeled concentrations by city local time (μg/m³)</caption>
              <thead><tr><th scope="col">Valid for</th><th scope="col">PM2.5</th><th scope="col">PM10</th></tr></thead>
              <tbody>{points.map((point) => (
                <tr key={point.validAt}><th scope="row"><time dateTime={point.validAt}>{localTime(point.validAt, context.location.timeZone, true)}</time></th>
                  <td>{point.pollutants.pm2_5.value ?? "Unavailable"}</td><td>{point.pollutants.pm10.value ?? "Unavailable"}</td></tr>
              ))}</tbody>
            </table>
          </details>
          <p className="forecast-note">Forecast source <a href={context.source.documentation}>{context.source.name}</a> · {context.source.originalSource}</p>
        </div>
      )}
    </Panel>
  );
}
