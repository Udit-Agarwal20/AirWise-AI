import { describe, expect, it } from "vitest";
import { impactCatalogue } from "@/data/emission-factors/catalogue";
import { factorCatalogueSchema, factorKg, type FactorCatalogue } from "@/lib/impact/factors";
import { estimateEmissions, validateEmissionEstimate } from "@/lib/impact/emissions";
import { estimateExposure, getOutdoorReference, validateExposureResult } from "@/lib/impact/exposure";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";
import { commute, impactNow, petrol, diesel, bus } from "../fixtures/impact/scenarios";
import type { Scenario } from "@/lib/impact/contract";
import { revision } from "../fixtures/planner/scenarios";

function calculated(input: Scenario = commute, catalogue = impactCatalogue) {
  const result = estimateEmissions(input, { now: impactNow, catalogue });
  if (result.status !== "estimate") throw Error(JSON.stringify(result));
  return result;
}

describe("factor evidence and boundary checks", () => {
  it("retains verified historical source values, distance basis and immutable version", () => {
    expect(impactCatalogue.factors.map((f) => [f.value, f.gas, f.distanceBasis])).toEqual([
      [0.127, "CO2", "vehicle-km"], [0.16, "CO2", "vehicle-km"], [0.0368, "CO2", "vehicle-km"], [0.015161, "CO2", "passenger-km"],
    ]);
    expect(Object.isFrozen(impactCatalogue.factors)).toBe(true);
    expect(impactCatalogue.factors.every((f) => f.geography === "IN" && f.locator && f.publicationYear === 2015)).toBe(true);
  });

  it("rejects invalid values, duplicate keys and missing source links", () => {
    const original = impactCatalogue.factors[0];
    for (const factors of [[original, original], [{ ...original, value: Infinity }], [{ ...original, url: "" }],
      [{ ...original, distanceBasis: "passenger-mile" }], [{ ...original, modes: ["car", "car"] }]]) {
      expect(factorCatalogueSchema.safeParse({ version: "test", factors }).success).toBe(false);
    }
  });

  it("normalizes grams and preserves the separate CO2e contract", () => {
    const factor = { ...impactCatalogue.factors[0], value: 127, massUnit: "g", gas: "CO2e" } as const;
    expect(factorKg(factor)).toBe(0.127);
    const position = { version: "synthetic", factors: [factor] };
    const input = { ...commute, alternative: { mode: "remote", distanceKm: null, occupancy: null, factorId: null } } satisfies Scenario;
    expect(calculated(input, position)).toMatchObject({ gas: "CO2e", unit: "kg CO2e/person", baseline: 12.7 });
    expect(calculated().unit).toBe("kg CO2/person");
  });

  it.each(["gas", "boundary", "geography"] as const)("blocks incompatible %s", (variant) => {
    const factors = impactCatalogue.factors.map((factor) => factor.id !== bus ? factor : {
      ...factor, ...(variant === "gas" ? { gas: "CO2e" as const } : variant === "boundary"
        ? { boundary: "upstream" as const } : { geography: "GB" as const }),
    });
    expect(estimateEmissions(commute, { now: impactNow, catalogue: { version: "synthetic", factors } }))
      .toMatchObject({ status: "unavailable", code: variant === "geography" ? "unsupported-mode" : "incompatible" });
  });

  it("leaves unknown factors, incompatible services and unsupported modes unavailable", () => {
    expect(estimateEmissions({ ...commute, baseline: { ...commute.baseline, factorId: null } }, { now: impactNow }))
      .toMatchObject({ code: "missing-factor" });
    expect(estimateEmissions({ ...commute, alternative: { ...commute.alternative, factorId: "unverified-rail" } }, { now: impactNow }))
      .toMatchObject({ code: "incompatible" });
    expect(estimateEmissions({ ...commute, alternative: { ...commute.alternative, mode: "mixed" } }, { now: impactNow }))
      .toMatchObject({ code: "unsupported-mode" });
  });
});

describe("deterministic transport emissions", () => {
  it("compares separate distances without applying occupancy twice to buses", () => {
    const expected = calculated({ ...commute, alternative: { ...commute.alternative, occupancy: 30 } });
    expect(expected.baseline).toBeCloseTo(12.7, 10);
    expect(expected.alternativeOnly).toBeCloseTo(1.81932, 10);
    expect(expected.difference).toBeCloseTo(10.88068, 10);
    expect(expected.scenarioTotal).toBeCloseTo(1.81932, 10);
  });

  it("requires occupancy and divides vehicle travel across people including the driver", () => {
    expect(estimateEmissions({ ...commute, baseline: { ...commute.baseline, occupancy: null } }, { now: impactNow }))
      .toMatchObject({ code: "insufficient" });
    const shared = calculated({ ...commute, alternative: { mode: "shared", distanceKm: 12, occupancy: 3, factorId: petrol } });
    expect(shared.scenarioTotal).toBeCloseTo(5.08, 10);
    expect(shared.difference).toBeCloseTo(7.62, 10);
  });

  it.each([[0, 12.7, 0], [25, 9.97983, 2.72017], [100, 1.81932, 10.88068]])(
    "models %d percent replacement", (replacement, scenarioTotal, difference) => {
      const result = calculated({ ...commute, replacement });
      expect(result.scenarioTotal).toBeCloseTo(scenarioTotal, 10);
      expect(result.difference).toBeCloseTo(difference, 10);
    });

  it.each([
    ["journey", null, null, 1.27], ["day", "return", null, 2.54], ["week", "one-way", null, 6.35],
    ["month", "return", 48, 50.8], ["year", "return", 48, 609.6],
  ] as const)("supports %s projections on explicit assumptions", (period, journey, activeWeeks, baseline) => {
    expect(calculated({ ...commute, period, journey, activeWeeks }).baseline).toBeCloseTo(baseline, 10);
  });

  it("requires active weeks and direct journey semantics rather than supplying them automatically", () => {
    for (const input of [{ ...commute, period: "year" }, { ...commute, journey: null }]) {
      expect(estimateEmissions(input, { now: impactNow })).toMatchObject({ code: "insufficient" });
    }
  });

  it("handles zero baseline, no difference, potential increase and removed commute", () => {
    const zero = calculated({ ...commute, baseline: { ...commute.baseline, distanceKm: 0 } });
    expect(zero.relative).toBeNull();
    expect(zero.difference).toBeCloseTo(-1.81932, 10);
    const longer = calculated({ ...commute, alternative: { ...commute.baseline, factorId: diesel, distanceKm: 12 } });
    expect(longer.difference).toBeCloseTo(-6.5, 10);
    expect(calculated({ ...commute, alternative: { ...commute.baseline } }).difference).toBe(0);
    const remote = calculated({ ...commute, alternative: { mode: "remote", factorId: null, occupancy: null, distanceKm: null } });
    expect(remote.scenarioTotal).toBe(0);
    expect(remote.limitations.join(" ")).toContain("total footprint remains unknown");
  });

  it("rejects nonfinite, negative, invalid and oversized values", () => {
    for (const trip of [{ distanceKm: NaN }, { distanceKm: "-2" }, { distanceKm: Infinity }, { occupancy: 0 }, { distanceKm: 501 }]) {
      expect(estimateEmissions({ ...commute, baseline: { ...commute.baseline, ...trip } }, { now: impactNow }))
        .toMatchObject({ code: "invalid" });
    }
  });

  it("ties fingerprints to the version and validates revision and result independently", () => {
    const input = { ...commute, revision, comparisonId: "transit" };
    const authority = { revision, comparisonId: "transit" };
    const settings = { now: impactNow, authority };
    const result = estimateEmissions(input, settings);
    expect(result.status).toBe("estimate");
    if (result.status !== "estimate") throw Error("Expected estimate");
    expect(estimateEmissions(input, settings)).toEqual(result);
    expect(estimateEmissions(input, { ...settings, catalogue: { ...impactCatalogue, version: "next" } }))
      .not.toMatchObject({ scenarioFingerprint: result.scenarioFingerprint });
    expect(estimateEmissions(input, { now: impactNow })).toMatchObject({ code: "outdated" });
    for (const corruption of [{ difference: -999 }, { scenarioTotal: -1 }, { unit: "kg CO2e/person" },
      { relative: null }, { medicalOutcome: 20 }, { factorCatalogueVersion: "fake" },
      { baselineFactor: { ...result.baselineFactor, locator: "fake" } }]) {
      expect(validateEmissionEstimate({ ...result, ...corruption }, input, settings)).toBe(false);
    }
    const reorderedCatalogue: FactorCatalogue = { ...impactCatalogue, factors: [...impactCatalogue.factors].reverse() };
    expect(calculated(commute, reorderedCatalogue)).toEqual(calculated());
  });
});

describe("separate outdoor concentration-time proxy", () => {
  const hypothetical = { source: "hypothetical", concentration: 60, unit: "μg/m³", baselineMinutes: 30, alternativeMinutes: 10 };
  const regional = { source: "regional", unit: "μg/m³", cityId: "delhi", baselineMinutes: 30, alternativeMinutes: 10 };
  it("compares the outdoor component and retains genuine zero", () => {
    const result = estimateExposure(hypothetical, null, impactNow);
    expect(result).toMatchObject({ status: "proxy", baseline: 30, alternative: 10, difference: 20, unit: "μg·h/m³", reference: null });
    expect(estimateExposure({ ...hypothetical, baselineMinutes: 0, concentration: 0 }, null, impactNow))
      .toMatchObject({ status: "proxy", baseline: 0, alternative: 0 });
    expect(estimateExposure({ ...hypothetical, concentration: null }, null, impactNow)).toMatchObject({ code: "insufficient" });
    expect(estimateExposure({ ...hypothetical, unit: "mg/m³" }, null, impactNow)).toMatchObject({ code: "invalid" });
    expect(validateExposureResult({ ...result, indoorConcentration: 0 }, hypothetical, null, impactNow)).toBe(false);
    expect(validateExposureResult({ ...result, baseline: 100 }, hypothetical, null, impactNow)).toBe(false);
  });

  it("accepts the current matching PM2.5 only as a regional reference, with explicit provenance", () => {
    const context = contextFixture();
    const result = estimateExposure(regional, context, fixtureNow);
    expect(result).toMatchObject({ source: "regional", baseline: 42.1, reference: { kind: "modeled", issuedAt: null } });
    expect(validateExposureResult({ ...result, safeHour: "08:00" }, regional, context, impactNow)).toBe(false);
    expect(getOutdoorReference(context, "mumbai", impactNow)).toBeNull();
    expect(getOutdoorReference(context, "delhi", impactNow + 4 * 3600_000)).toBeNull();
    expect(estimateExposure(regional, null, impactNow)).toMatchObject({ code: "environment" });
    context.quality.delivery = "fallback";
    expect(getOutdoorReference(context, "delhi", impactNow)).toBeNull();
  });
});
