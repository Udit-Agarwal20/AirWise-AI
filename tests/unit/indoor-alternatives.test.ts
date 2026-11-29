import { describe, expect, it } from "vitest";
import { evidence } from "@/data/guidance/phase6-sources";
import { indoorGuidance, indoorIds } from "@/data/guidance/indoor-guidance";
import { sustainableGuidance, alternativeIds } from "@/data/guidance/sustainable-guidance";
import { assessmentSchema, indoorRecommendations, validateIndoorResult } from "@/lib/indoor/engine";
import { IndoorRepository, indoorStorageKey } from "@/lib/indoor/repository";
import { LocalProfileRepository } from "@/lib/profile/local-repository";
import { makeHandoff, sustainableComparisons, validateComparisons } from "@/lib/alternatives/engine";
import { assessPlanningEnvironment } from "@/lib/planner/environment";
import type { UserProfile } from "@/lib/profile/model";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";
import { personas, revision } from "../fixtures/planner/scenarios";
import { memoryStorage } from "../profile-fixtures";

const high = assessPlanningEnvironment(contextFixture(), "delhi", fixtureNow, true);
const moderate = assessPlanningEnvironment(contextFixture("mumbai"), "mumbai", fixtureNow, true);
const caregiver = { ...personas.caregiver, household: { cooking: "gas", purifier: "yes" }, budget: "low" } satisfies UserProfile;
const driver = { ...personas.professional, budget: "low" } satisfies UserProfile;
const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id);

describe("household source and safety rules", () => {
  it("uses strict, optional answers and treats unknown, private, and no as unconfirmed", () => {
    expect(assessmentSchema.safeParse({ address: "example" }).success).toBe(false);
    expect(assessmentSchema.safeParse({ exhaust: true }).success).toBe(false);
    const result = indoorRecommendations({ assessment: { exhaust: "unknown", smoking: "private", dust: "no" }, household: {} });
    expect(ids(result.recommendations)).toEqual(["ventilation"]);
  });

  it.each([
    ["gas", "gas"], ["solid", "solid"], ["mixed", "solid"], ["electric", "electric"], ["unknown", "ventilation"],
  ] as const)("matches %s cooking to %s guidance", (cooking, rule) => {
    const input = { assessment: {}, household: { cooking } };
    expect(ids(indoorRecommendations(input).recommendations)[0]).toBe(rule);
  });

  it("uses confirmed equipment for a caregiver and ranks source control first", () => {
    const input = { assessment: { exhaust: "yes", incense: "yes", purifierType: "mechanical", damp: "yes" },
      household: caregiver.household, budget: caregiver.budget };
    const actions = ids(indoorRecommendations(input).recommendations);
    expect(actions).toEqual(["fragrance", "gas", "exhaust", "ventilation", "particles", "filter-care", "moisture"]);
    expect(indoorGuidance.particles.limits).toContain("do not remove all pollutants");
    expect(indoorGuidance.ventilation.limits).toContain("window-opening time");
  });

  it("prioritizes source reduction and respects the low-budget student", () => {
    const input = { assessment: { purchase: "yes", heating: "yes", waste: "yes", damp: "yes" },
      household: { purifier: "no" }, budget: personas.student.budget };
    expect(ids(indoorRecommendations(input).recommendations)).toEqual(["heating", "waste", "moisture-report", "ventilation"]);
  });

  it("only shows equipment choices with compatible budget and explicit willingness", () => {
    for (const purchase of ["yes", "unknown"] as const) {
      const input = { assessment: { purchase }, household: { purifier: "no", cooking: "solid" }, budget: "moderate" };
      const actions = ids(indoorRecommendations(input).recommendations);
      expect(actions.includes("filter-option")).toBe(purchase === "yes");
      expect(actions.includes("cleaner-cooking")).toBe(purchase === "yes");
    }
  });

  it("treats unknown purifier type honestly and never assumes an unavailable one", () => {
    const input = { assessment: { purifierType: "mechanical" }, household: { purifier: "unknown" } };
    expect(ids(indoorRecommendations(input).recommendations)).toEqual(["ventilation"]);
    const uncertain = indoorRecommendations({ assessment: {}, household: { purifier: "yes" } });
    expect(ids(uncertain.recommendations)).toContain("purifier-check");
    expect(ids(uncertain.recommendations)).not.toContain("particles");
  });

  it.each(["gas", "co", "fire", "combustion"] as const)("prioritizes an explicit %s report", (emergency) => {
    const input = { assessment: { emergency, smoking: "yes", exhaust: "yes" } as const, household: caregiver.household };
    const actual = indoorRecommendations(input);
    expect(actual).toEqual({ version: 1, emergency, recommendations: [] });
    expect(validateIndoorResult({ ...actual, recommendations: [{ id: "smoke", applicability: "applicable" }] }, input)).toBe(false);
  });

  it("rejects known but ineligible equipment, fake evidence, timing and numerical efficacy", () => {
    const input = { assessment: {}, household: { purifier: "no" } as const, budget: "free" as const };
    const valid = indoorRecommendations(input);
    const [{ id, applicability }] = valid.recommendations;
    for (const unsafe of [
      { id: "particles", applicability: "applicable" }, { id: "filter-option", applicability: "conditional" },
      { id: "ozone", applicability }, { id, applicability, recommendedTime: "11:00" },
      { id, applicability, indoorAqi: 22 }, { id, applicability, pmReductionPercent: 35 },
      { id, applicability, action: "Close required vents" }, { id, applicability, evidence: ["fabricated"] },
    ]) expect(validateIndoorResult({ ...valid, recommendations: [unsafe] }, input)).toBe(false);
    expect(validateIndoorResult({ ...valid, recommendations: [...valid.recommendations, ...valid.recommendations] }, input)).toBe(false);
  });

  it("uses stable, reviewed evidence IDs and official HTTPS sources", () => {
    expect(new Set(indoorIds).size).toBe(indoorIds.length);
    expect(new Set(alternativeIds).size).toBe(alternativeIds.length);
    for (const item of [...Object.values(indoorGuidance), ...Object.values(sustainableGuidance)]) {
      for (const key of item.evidence) expect(new URL(evidence[key].url).protocol).toBe("https:");
    }
  });
});

describe("qualitative comparison and handoff", () => {
  it("distinguishes unknown and confirmed transport availability", () => {
    const input = { profile: driver, options: { carpool: "yes" }, environment: high, assessment: {} };
    const comparisons = sustainableComparisons(input);
    expect(comparisons[0]).toMatchObject({ id: "carpool", feasibility: "reported" });
    expect(comparisons.find(({ id }) => id === "transit")).toMatchObject({ feasibility: "conditional" });
    expect(sustainableComparisons(input)).toEqual(comparisons);
    expect(sustainableGuidance.carpool.exposure).not.toBe(sustainableGuidance.carpool.emissions);
  });

  it("protects fixed outdoor work and restricted commute, even when a mode is available", () => {
    const input = { profile: { ...driver, lifestyle: personas.outdoor.lifestyle,
      routine: driver.routine.map((item) => item.category === "commute" ? { ...item, schedule: "fixed" as const } : item) },
      options: { transit: "yes", remote: "yes" }, environment: high, assessment: {} };
    expect(ids(sustainableComparisons(input))).not.toContain("transit");
    expect(ids(sustainableComparisons(input))).not.toContain("remote");
    expect(ids(sustainableComparisons({ ...input, profile: driver })).includes("remote")).toBe(false);
  });

  it("gives a remote worker errand comparisons without adding a commute", () => {
    const input = { profile: { ...personas.remote, routine: driver.routine.filter(({ category }) => category === "errands" || category === "shopping") },
      options: { carpool: "yes" }, environment: null, assessment: {} };
    expect(ids(sustainableComparisons(input))).toEqual(["errands"]);
  });

  it.each(["no", "na"] as const)("withholds substitutions when profile availability is %s", (alternatives) => {
    const result = sustainableComparisons({ profile: { ...driver, transport: { ...driver.transport, alternatives } },
      options: { carpool: "yes" }, environment: null, assessment: {} });
    expect(ids(result)).not.toContain("carpool");
    expect(ids(result)).toContain("idle");
  });

  it("filters unknown costs for free-only budgets and suppresses optional comparisons in emergencies", () => {
    const input = { profile: { ...driver, budget: "free" }, options: { carpool: "yes" }, environment: high, assessment: {} };
    expect(ids(sustainableComparisons(input))).not.toContain("carpool");
    expect(sustainableComparisons({ ...input, assessment: { emergency: "gas" } })).toEqual([]);
  });

  it("withholds active modes on elevated, stale, mismatched or unavailable context", () => {
    const input = { profile: { ...driver, cityId: "mumbai" }, options: { cycle: "yes", walk: "yes" }, assessment: {} };
    const stale = assessPlanningEnvironment(contextFixture("mumbai"), "mumbai", fixtureNow + 3 * 3600_000, true);
    const mismatch = assessPlanningEnvironment(contextFixture(), "mumbai", fixtureNow, true);
    for (const environment of [high, stale, mismatch, null]) {
      expect(ids(sustainableComparisons({ ...input, environment }))).not.toContain("cycle");
    }
    expect(sustainableComparisons({ ...input, environment: moderate }).find(({ id }) => id === "cycle"))
      .toMatchObject({ feasibility: "conditional" });
  });

  it("rejects fabricated savings and preserves optional inputs without an estimate", () => {
    const input = { profile: driver, options: { carpool: "yes" }, environment: high, assessment: {} } as const;
    const [comparison] = sustainableComparisons(input);
    expect(validateComparisons([{ ...comparison, expectedCo2: 100 }], input)).toBe(false);
    expect(validateComparisons([comparison, comparison], input)).toBe(false);
    expect(makeHandoff(input, comparison, revision, 3)).toMatchObject({
      baselineMode: "car", alternativeMode: "shared", occupancy: 3, distanceKm: null, environmentalSource: "modeled",
    });
    expect(makeHandoff(input, comparison, revision, 0)).toBeNull();
  });
});

describe("checklist persistence", () => {
  it("persists explicit acceptance, completion, skipping, and undo without duplicate writes", async () => {
    const storage = memoryStorage();
    const repo = new IndoorRepository(storage);
    expect(repo.update("smoke", "completed")).toEqual({});
    repo.update("smoke", "accepted");
    repo.update("smoke", "completed");
    const saved = storage.getItem(indoorStorageKey);
    repo.update("smoke", "completed");
    expect(storage.getItem(indoorStorageKey)).toBe(saved);
    expect(new IndoorRepository(storage).load()).toEqual({ smoke: "completed" });
    expect(repo.update("smoke", "suggested")).toEqual({ smoke: "suggested" });
    expect(repo.update("smoke", "skipped")).toEqual({ smoke: "skipped" });
    const profiles = new LocalProfileRepository(() => storage, () => revision);
    const savedProfile = await profiles.saveProfile(caregiver, null);
    await profiles.deleteProfile(savedProfile.revision);
    expect(storage.getItem(indoorStorageKey)).toBeNull();
  });

  it("preserves invalid records and surfaces unavailable writes", () => {
    const storage = memoryStorage();
    storage.setItem(indoorStorageKey, '{"version":1,"actions":{"unknown":"completed"}}');
    expect(() => new IndoorRepository(storage).update("gas", "accepted")).toThrow();
    expect(storage.getItem(indoorStorageKey)).toContain("unknown");
    new IndoorRepository(storage).clear();
    expect(() => new IndoorRepository({ ...storage, setItem: () => { throw new Error("quota"); } })
      .update("gas", "accepted")).toThrow("quota");
  });
});
