import { Activity, CloudOff, MapPin } from "lucide-react";
import type { City } from "@/data/cities";
import type { AirState } from "@/hooks/use-air-quality";
import { localTime } from "@/lib/air-quality/freshness";
import { aqiLabels } from "@/lib/air-quality/standards";
import { Status } from "@/components/page-elements";

export function AirOverview({ city, state }: { city?: City; state: AirState }) {
  const data = state.status === "ready" ? state.context : null;
  const current = data?.current;
  const aqi = current?.aqi;
  const stale = data?.quality.freshness === "stale";
  const kind = data?.source.kind === "observed" ? "Station observation" : "Modeled estimate";
  const heading = state.status === "idle" ? "Choose a city to see its air quality"
    : state.status === "loading" ? "Loading air quality"
      : current ? "Current air quality" : "Air quality unavailable";
  const label = stale ? "Stale estimate" : data?.quality.freshness === "unknown" ? "Current freshness unknown"
    : data?.quality.delivery === "cache" ? "Cached data" : data ? kind : state.status === "loading" ? "Requesting data" : "Data unavailable";
  const sampleTime = current?.observedAt ?? current?.validAt;

  return (
    <section className="air-overview" aria-labelledby="air-heading">
      <div className="air-content">
        <div className="air-art" aria-hidden="true" />
        <div className="air-copy">
          <div className="air-meta">
            <span className="eyebrow"><Activity size={15} aria-hidden="true" />Outdoor conditions</span>
            <Status tone={stale || !data ? "warning" : "neutral"}>{label}</Status>
          </div>
          <h2 id="air-heading" className={aqi ? "air-measurement-heading" : undefined}>{stale && current ? "Last available air quality" : heading}</h2>
          {aqi && <div className="air-aqi">
            <strong>{aqi.value}</strong>
            <div><span className="air-aqi-standard">{aqiLabels[aqi.standard]} · {kind}</span>
              <p>{aqi.category ?? "Category unavailable"}</p></div>
          </div>}
          {!aqi && <p>{state.status === "idle" ? "Preview outdoor conditions in any supported city."
            : state.status === "loading" ? "Checking outdoor conditions for the selected city."
              : data ? "The current index is unavailable for this response." : "Air quality information is temporarily unavailable."}</p>}
        </div>
      </div>
      <dl className="air-details">
        <div><dt><MapPin size={14} aria-hidden="true" />Location</dt><dd>{city?.name ?? "No city selected"}</dd></div>
        <div><dt>AQI standard</dt><dd>{aqi ? aqiLabels[aqi.standard] : "Unavailable"}</dd></div>
        <div><dt>PM2.5</dt><dd>{current?.pollutants.pm2_5.value == null ? "Unavailable" :
          `${current.pollutants.pm2_5.value} ${current.pollutants.pm2_5.unit}`}</dd></div>
        <div><dt><CloudOff size={14} aria-hidden="true" />Source / data type</dt><dd>{data ? `${data.source.name} / ${data.source.kind}` : "Unavailable"}</dd></div>
        <div><dt>{current?.observedAt ? "Measured at" : "Valid for"}</dt><dd>{sampleTime && data
          ? <time dateTime={sampleTime}>{localTime(sampleTime, data.location.timeZone)}</time> : "Unavailable"}</dd></div>
      </dl>
    </section>
  );
}
