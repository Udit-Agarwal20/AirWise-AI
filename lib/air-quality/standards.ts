export const aqiStandards = ["US_AQI", "EU_AQI", "IN_CPCB_AQI"] as const;
export type AqiStandard = (typeof aqiStandards)[number];

export const aqiLabels: Record<AqiStandard, string> = {
  US_AQI: "US AQI", EU_AQI: "European AQI", IN_CPCB_AQI: "India CPCB AQI",
};

const scales: Record<AqiStandard, readonly [number, string][]> = {
  US_AQI: [[50, "Good"], [100, "Moderate"], [150, "Unhealthy for sensitive groups"], [200, "Unhealthy"], [300, "Very unhealthy"], [Infinity, "Hazardous"]],
  EU_AQI: [[20, "Good"], [40, "Fair"], [60, "Moderate"], [80, "Poor"], [100, "Very poor"], [Infinity, "Extremely poor"]],
  IN_CPCB_AQI: [[50, "Good"], [100, "Satisfactory"], [200, "Moderately polluted"], [300, "Poor"], [400, "Very poor"], [500, "Severe"]],
};

export function aqiCategory(standard: AqiStandard, value: number) {
  if (!Number.isFinite(value) || value < 0) return null;
  return scales[standard].find(([limit]) => value <= limit)?.[1] ?? null;
}
