import { aqiLabels, type AqiStandard } from "@/lib/air-quality/standards";

const usBands = ["Good", "Moderate", "Unhealthy for sensitive groups", "Unhealthy", "Very unhealthy", "Hazardous"] as const;

export function AqiInstrument({ aqi, kind }: {
  aqi: { standard: AqiStandard; value: number; category: string | null };
  kind: string;
}) {
  const band = aqi.standard === "US_AQI" ? usBands.findIndex((category) => category === aqi.category) : -1;

  return <div className="air-aqi aqi-instrument" data-band={band}>
    <div className="aqi-dial">
      <svg viewBox="0 0 176 176" aria-hidden="true" focusable="false">
        <circle cx="88" cy="88" r="64" className="aqi-inner-ring" />
        {usBands.map((name, index) => <circle key={name} cx="88" cy="88" r="78" pathLength="100"
          transform="rotate(-90 88 88)" strokeDasharray="13.7 86.3" strokeDashoffset={-index * (100 / 6)}
          data-current={index === band} className="aqi-band" />)}
      </svg>
      <strong>{aqi.value}</strong>
    </div>
    <div className="aqi-caption">
      <span className="air-aqi-standard">{aqiLabels[aqi.standard]} · {kind}</span>
      <p className="aqi-category">{aqi.category ?? "Category unavailable"}</p>
      {band !== -1 && <span className="aqi-band-label">Highlighted segment shows category</span>}
    </div>
  </div>;
}
