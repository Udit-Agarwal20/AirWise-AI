import type { Scenario } from "./contract";

const detailed = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
export function impactValue(value: number) {
  return value !== 0 && Math.abs(value) < 0.001 ? (value < 0 ? "−<0.001" : "<0.001") : detailed.format(value);
}

export function impactPrimary(value: number, period: Scenario["period"]) {
  if (value !== 0 && Math.abs(value) < 0.01) return impactValue(value);
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: period === "year" ? 1 : 2 }).format(value);
}

export function differenceLabel(value: number) {
  return value > 0 ? "Potential reduction" : value < 0 ? "Potential increase" : "No estimated difference";
}
