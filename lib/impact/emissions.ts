import { impactCatalogue } from "@/data/emission-factors/catalogue";
import { calculationVersion, emissionEstimateSchema, issue, scenarioSchema, type EmissionEstimate, type EmissionOutcome,
  type Scenario, type Trip } from "./contract";
import { factorCatalogueSchema, factorKg, factorsForMode, zeroDirectMode, type Factor, type FactorCatalogue } from "./factors";

const assumptions = ["Emissions are allocated per traveller using the supplied scenario inputs.",
  "The replacement share changes kilometres for the specified journeys only.",
  "A return commute uses the entered one-way distance for both legs."];
const limitations = ["Allocated differences do not establish vehicles taken off the road or achieved savings.",
  "Direct-only estimates exclude fuel supply, electricity generation, vehicle manufacture and other lifecycle sources.",
  "Remote participation removes the specified commute legs only. Its total footprint remains unknown."];

function legCount(input: Scenario) {
  if (input.period === "journey") return 1;
  if (!input.journey) return null;
  const perDay = input.journey === "return" ? 2 : 1;
  if (input.period === "day") return perDay;
  if (input.daysPerWeek === null) return null;
  const weekly = input.daysPerWeek * perDay;
  if (input.period === "week") return weekly;
  if (input.activeWeeks === null) return null;
  return weekly * input.activeWeeks / (input.period === "month" ? 12 : 1);
}

function selection(trip: Trip, catalogue: FactorCatalogue) {
  if (!trip.mode) return issue("insufficient", "Choose a travel mode for both sides.");
  if (zeroDirectMode(trip.mode)) {
    if (trip.factorId) return issue("incompatible", "Remove the factor from the zero-direct-commute mode.");
    if ((trip.mode === "walk" || trip.mode === "cycle") && trip.distanceKm === null) return issue("insufficient", "Enter the distance for both travelled options.");
    return { factor: null, perLeg: 0 };
  }
  const choices = factorsForMode(trip.mode, catalogue.factors);
  if (!choices.length) return issue("unsupported-mode", "This mode has no approved India factor. Choose a supported mode to compare.");
  if (!trip.factorId) return issue("missing-factor", "Select a matching vehicle or service factor. If yours is unlisted, leave it unselected.");
  const factor = choices.find(({ id }) => id === trip.factorId);
  if (!factor) return issue("incompatible", "The selected factor does not match this mode or Indian reference geography.");
  if (trip.distanceKm === null) return issue("insufficient", "Enter each travelled option’s one-way distance.");
  if (factor.distanceBasis === "vehicle-km" && trip.occupancy === null) {
    return issue("insufficient", "Enter the number of people in each private or shared vehicle, including the driver.");
  }
  return { factor, perLeg: trip.distanceKm * factorKg(factor) / (factor.distanceBasis === "vehicle-km" ? trip.occupancy! : 1) };
}

function matchingBoundaries(a: Factor | null, b: Factor | null) {
  if (!a || !b) return (a ?? b)?.boundary !== "upstream" && (a ?? b)?.boundary !== "lifecycle";
  return a.gas === b.gas && a.boundary === b.boundary && a.geography === b.geography;
}

function fingerprint(text: string) {
  let left = 2166136261, right = 5381;
  for (const char of text) {
    const code = char.charCodeAt(0);
    left = Math.imul(left ^ code, 16777619);
    right = Math.imul(right, 33) ^ code;
  }
  return [left, right].map((value) => (value >>> 0).toString(16).padStart(8, "0")).join("");
}

type Authority = { revision: string | null; comparisonId: string | null };
export type CalculationOptions = { now: number; authority?: Authority; catalogue?: FactorCatalogue };
const defaultAuthority: Authority = { revision: null, comparisonId: null };

function authorityMatches(input: Scenario, authority: Authority) {
  return input.revision === authority.revision && input.comparisonId === authority.comparisonId;
}

function validClock(now: number) {
  return Number.isSafeInteger(now) && now >= 0 && now < 253402214400000;
}

export function estimateEmissions(raw: unknown, { now, authority = defaultAuthority, catalogue = impactCatalogue }: CalculationOptions): EmissionOutcome {
  const checked = scenarioSchema.safeParse(raw);
  if (!checked.success || !validClock(now) || !factorCatalogueSchema.safeParse(catalogue).success) {
    return issue("invalid", "Check that all distances, people, and frequencies are within the form limits.");
  }
  const input = checked.data;
  if (!authorityMatches(input, authority)) return issue("outdated", "The profile or selected comparison changed. Reopen your comparison before calculating.");
  const baseline = selection(input.baseline, catalogue);
  if ("status" in baseline) return baseline;
  const alternative = selection(input.alternative, catalogue);
  if ("status" in alternative) return alternative;
  if (!matchingBoundaries(baseline.factor, alternative.factor)) return issue("incompatible", "Compare factors with the same gas basis and accounting boundary.");
  const legs = legCount(input);
  if (legs === null) return issue("insufficient", "Choose the journey type and enter the frequency or active weeks required for this projection.");
  const share = input.replacement / 100;
  const total = baseline.perLeg * legs;
  const alternativeOnly = alternative.perLeg * legs;
  const difference = (baseline.perLeg - alternative.perLeg) * legs * share + 0;
  const factor = baseline.factor ?? alternative.factor;
  const gas = factor?.gas ?? "CO2";
  const scenarioFingerprint = fingerprint(JSON.stringify([calculationVersion, catalogue.version, input]));
  const result: EmissionEstimate = {
    status: "estimate", resultId: fingerprint(scenarioFingerprint + now), calculationVersion,
    factorCatalogueVersion: catalogue.version, scenarioFingerprint, calculatedAt: new Date(now).toISOString(), input,
    revision: input.revision, baselineFactor: baseline.factor, alternativeFactor: alternative.factor,
    gas, boundary: factor?.boundary ?? "direct", unit: `kg ${gas}/person`,
    baseline: total, alternativeOnly, scenarioTotal: total * (1 - share) + alternativeOnly * share, difference,
    relative: total === 0 ? null : difference / total * 100, period: input.period, legs,
    dataQuality: "scenario", comparability: "compatible", assumptions, limitations,
  };
  return validateEmissionEstimate(result, input, { now, authority, catalogue }) ? result
    : issue("invalid", "The result could not be validated.");
}

const same = (a: number, b: number) => Math.abs(a - b) <= 16 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));

export function validateEmissionEstimate(raw: unknown, source: unknown,
  { now, authority = defaultAuthority, catalogue = impactCatalogue }: CalculationOptions) {
  const checked = emissionEstimateSchema.safeParse(raw);
  const original = scenarioSchema.safeParse(source);
  if (!checked.success || !original.success || !validClock(now) || !factorCatalogueSchema.safeParse(catalogue).success) return false;
  const result = checked.data;
  const input = original.data;
  const key = fingerprint(JSON.stringify([calculationVersion, catalogue.version, input]));
  const legs = legCount(input);
  if (!authorityMatches(input, authority) || result.revision !== input.revision || JSON.stringify(input) !== JSON.stringify(result.input)
    || result.factorCatalogueVersion !== catalogue.version || result.scenarioFingerprint !== key
    || result.resultId !== fingerprint(key + now) || result.calculatedAt !== new Date(now).toISOString()
    || result.period !== input.period || legs === null || result.legs !== legs) return false;

  function verifySide(trip: Trip, listed: Factor | null) {
    if (!trip.mode) return null;
    if (zeroDirectMode(trip.mode)) {
      const physicalTravel = trip.mode === "walk" || trip.mode === "cycle";
      return trip.factorId || listed || (physicalTravel && trip.distanceKm === null) ? null : 0;
    }
    const approved = catalogue.factors.find(({ id }) => id === trip.factorId);
    if (!approved || !listed || JSON.stringify(factorCatalogueSchema.shape.factors.element.parse(approved)) !== JSON.stringify(listed)
      || approved.geography !== "IN" || !approved.modes.includes(trip.mode) || trip.distanceKm === null) return null;
    const divisor = approved.distanceBasis === "passenger-km" ? 1 : trip.occupancy;
    if (!divisor) return null;
    return (trip.distanceKm * result.legs * approved.value) / (divisor * (approved.massUnit === "kg" ? 1 : 1000));
  }
  const base = verifySide(input.baseline, result.baselineFactor);
  const changed = verifySide(input.alternative, result.alternativeFactor);
  if (base === null || changed === null || !matchingBoundaries(result.baselineFactor, result.alternativeFactor)) return false;
  const factor = result.baselineFactor ?? result.alternativeFactor;
  const weight = input.replacement / 100;
  const expected = base * (1 - weight) + changed * weight;
  const change = (base - changed) * weight;
  const share = base === 0 ? null : change / base * 100;
  return result.gas === (factor?.gas ?? "CO2") && result.boundary === (factor?.boundary ?? "direct")
    && result.unit === `kg ${result.gas}/person` && same(base, result.baseline) && same(changed, result.alternativeOnly)
    && same(expected, result.scenarioTotal) && same(change, result.difference)
    && (share === null ? result.relative === null : result.relative !== null && same(result.relative, share))
    && JSON.stringify(result.assumptions) === JSON.stringify(assumptions)
    && JSON.stringify(result.limitations) === JSON.stringify(limitations);
}
