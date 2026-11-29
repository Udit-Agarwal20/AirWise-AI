import { describe, expect, it } from "vitest";
import { expandRoutine, localDate } from "@/lib/planner/activities";
import { planningProfile, planSchema } from "@/lib/planner/contract";
import { generatePlan, validatePlan } from "@/lib/planner/engine";
import { assessPlanningEnvironment } from "@/lib/planner/environment";
import { addPlan, LocalPlanRepository, planStorageKey, setPlanStatus } from "@/lib/planner/repository";
import { fixtureNow, contextFixture } from "../fixtures/air-quality/provider";
import { planInput, personas, slot } from "../fixtures/planner/scenarios";
import { memoryStorage } from "../profile-fixtures";

describe("date-aware routine expansion", () => {
  it("uses a local civil date and displays carryover, phase, and overlaps", () => {
    const now = Date.parse("2026-11-28T18:45:00Z");
    expect(localDate(now, "Asia/Kolkata")).toBe("2026-11-29");
    expect(localDate(now, "UTC")).toBe("2026-11-28");
    const night = slot(1, { days: ["sat"], start: "23:30", duration: 120 });
    const early = slot(2, { days: ["sun"], start: "00:30" });
    const afternoon = slot(3, { days: ["sun"], start: "14:00" });
    const timeline = expandRoutine([afternoon, early, night], "2026-11-29", "Asia/Kolkata", now);
    expect(timeline.map(({ startDate, startMinute, endMinute, phase, overlaps }) =>
      [startDate, startMinute, endMinute, phase, overlaps])).toEqual([
      ["2026-11-28", -30, 90, "in-progress", true],
      ["2026-11-29", 30, 60, "upcoming", true],
      ["2026-11-29", 840, 870, "upcoming", false],
    ]);
  });

  it("excludes elapsed suggestions and handles empty dates", () => {
    const input = planInput("student", Date.parse("2026-11-29T18:00:00Z"));
    expect(generatePlan(input).actions).toEqual([]);
    expect(generatePlan({ ...input, profile: { ...input.profile, routine: [] } }).activities).toEqual([]);
  });
});

describe("environmental planning eligibility", () => {
  it("uses partial modeled evidence without trusting timing, even with a forged true flag", () => {
    const context = contextFixture();
    context.quality.suitableForSafetyTiming = true;
    expect(assessPlanningEnvironment(context, "delhi", fixtureNow, true)).toMatchObject({
      mode: "limited-context", source: "modeled", aqi: { standard: "US_AQI" }, suitableForSafetyTiming: false, issuedAt: null,
    });
  });

  it.each(["stale", "unknown"] as const)("suppresses severity for %s data", (freshness) => {
    const input = planInput();
    input.environment!.quality.freshness = freshness;
    const plan = generatePlan(input);
    expect(plan.environment).toMatchObject({ mode: "general-guidance", reason: freshness, aqi: null });
    expect(plan.actions.map(({ ruleId }) => ruleId)).toContain("lighter-activity");
    expect(plan.actions.map(({ ruleId }) => ruleId)).not.toContain("indoor-exercise");
  });

  it("rejects mismatched cities and incompatible or mixed AQI evidence", () => {
    const input = planInput();
    expect(() => generatePlan({ ...input, environment: contextFixture("mumbai") })).toThrow("CITY_MISMATCH");
    expect(() => generatePlan({ ...input, cityId: "mumbai" })).toThrow("CITY_MISMATCH");
    input.environment!.current!.aqi!.standard = "IN_CPCB_AQI";
    input.environment!.current!.aqi!.category = "Moderately polluted";
    expect(generatePlan(input).environment).toMatchObject({ aqi: null, reason: "unsupported-standard" });
  });

  it("ages snapshots using the current clock and avoids projecting current AQI onto another date", () => {
    const input = planInput();
    expect(generatePlan({ ...input, now: input.now + 3 * 3600_000 }).environment.reason).toBe("stale");
    expect(generatePlan({ ...input, localDate: "2026-11-30" }).environment).toMatchObject({ reason: "other-date", aqi: null });
  });
});

describe("deterministic rules and independent validation", () => {
  it.each([
    ["student", ["commitment-wait", "indoor-exercise"]],
    ["professional", ["commitment-wait", "trip-option", "combine-errands"]],
    ["outdoor", ["occupational-break"]],
    ["caregiver", ["commitment-wait", "combine-errands", "avoid-optional-smoke"]],
    ["remote", ["indoor-exercise"]],
    ["outage", ["commitment-wait", "lighter-activity", "avoid-optional-smoke"]],
  ] as const)("plans for %s using the applicable rules", (persona, ids) => {
    expect(generatePlan(planInput(persona)).actions.map(({ ruleId }) => ruleId)).toEqual(ids);
  });

  it("ranks a conditional option only if the user can consider it", () => {
    const input = planInput("professional");
    for (const profile of [
      { ...input.profile, budget: "free" },
      { ...input.profile, transport: { ...input.profile.transport, alternatives: "no" } },
    ]) {
      const ids = generatePlan({ ...input, profile }).actions.map(({ ruleId }) => ruleId);
      expect(ids).toContain("avoid-idling");
      expect(ids).not.toContain("trip-option");
    }
  });

  it("does not turn a lower modeled hourly forecast into an action time", () => {
    const input = planInput();
    const fresh = generatePlan(input);
    const timed = { ...fresh, actions: fresh.actions.map((item) => ({ ...item, proposedStart: "05:00" })) };
    expect(validatePlan(timed, input)).toBe(false);
    const moderate = generatePlan({ ...input,
      profile: { ...input.profile, cityId: "mumbai" }, cityId: "mumbai", environment: contextFixture("mumbai") });
    expect(moderate.actions.map(({ ruleId }) => ruleId)).toContain("lighter-activity");
    expect(moderate.actions.map(({ ruleId }) => ruleId)).not.toContain("indoor-exercise");
  });

  it("rejects changed fixed activities, unknown evidence, duplicates and ineligible actions", () => {
    const input = planInput();
    const plan = generatePlan(input);
    const [first, second] = plan.actions;
    expect(validatePlan({ ...plan, activities: plan.activities.map((item) =>
      ({ ...item, original: { ...item.original, start: "07:00" } })) }, input)).toBe(false);
    expect(validatePlan({ ...plan, actions: [first, first] }, input)).toBe(false);
    expect(validatePlan({ ...plan, actions: [{ ...first, ruleId: "fabricated" }] }, input)).toBe(false);
    expect(validatePlan({ ...plan, actions: [{ ...second, occurrenceId: first.occurrenceId,
      id: `${first.occurrenceId}/${second.ruleId}` }] }, input)).toBe(false);
  });

  it("preserves invariants over varied generated restrictions and times", () => {
    for (let index = 1; index <= 32; index++) {
      const input = planInput();
      const routine = Array.from({ length: 8 }, (_, i) => slot(i + 1, {
        start: `${String((index * 17 + i * 7) % 24).padStart(2, "0")}:10`,
        duration: (index * 91 + i * 71) % 1440 + 1,
        schedule: i % 2 ? "fixed" : "flexible",
        category: i % 2 ? "school" : "exercise", constraint: i % 3 === 0 ? "Private constraint" : undefined,
      }));
      const withRoutine = { ...input, profile: { ...input.profile, routine } };
      const before = JSON.stringify(withRoutine);
      const plan = generatePlan(withRoutine);
      expect(generatePlan(withRoutine)).toEqual(plan);
      expect(JSON.stringify(withRoutine)).toBe(before);
      expect(new Set(plan.actions.map(({ id }) => id)).size).toBe(plan.actions.length);
      for (const item of plan.activities) {
        expect(item.endMinute - item.startMinute).toBe(item.original.duration);
        expect(item.original).toEqual(routine.find(({ id }) => id === item.original.id));
        if (item.original.constraint) expect(plan.actions.some((action) => action.occurrenceId === item.occurrenceId)).toBe(false);
      }
    }
  });

  it("fingerprints profile changes and the relevant environmental class", () => {
    const input = planInput();
    const first = generatePlan(input);
    expect(generatePlan({ ...input, now: input.now + 1000 }).planId).toBe(first.planId);
    expect(generatePlan({ ...input, profile: planningProfile(personas.remote) }).planId).not.toBe(first.planId);
    expect(generatePlan({ ...input, environment: null }).planId).not.toBe(first.planId);
  });
});

describe("guest plan repository", () => {
  it("round-trips and updates actions idempotently, then preserves states on regeneration", () => {
    const store = memoryStorage();
    const repository = new LocalPlanRepository(store);
    const plan = generatePlan(planInput());
    const id = plan.actions[0].id;
    repository.update((history) => addPlan(history, plan));
    expect(repository.update((history) => setPlanStatus(history, plan.planId, id, "completed"))[0].actions[0].status).toBe("suggested");
    repository.update((history) => setPlanStatus(history, plan.planId, id, "accepted"));
    repository.update((history) => setPlanStatus(history, plan.planId, id, "completed"));
    const older = store.getItem(planStorageKey);
    repository.update((history) => setPlanStatus(history, plan.planId, id, "completed"));
    expect(store.getItem(planStorageKey)).toBe(older);
    const next = generatePlan({ ...planInput(), environment: null });
    repository.update((history) => addPlan(history, next));
    expect(new LocalPlanRepository(store).load()[0].actions[0].status).toBe("completed");
    expect(new LocalPlanRepository(memoryStorage()).load()).toEqual([]);
  });

  it("protects corrupt records and storage failures", () => {
    const storage = memoryStorage();
    const repository = new LocalPlanRepository(storage);
    storage.setItem(planStorageKey, "{broken");
    expect(() => repository.update(() => [])).toThrow();
    expect(storage.getItem(planStorageKey)).toBe("{broken");
    repository.clear();
    expect(repository.load()).toEqual([]);
    expect(() => new LocalPlanRepository({ ...storage, setItem: () => { throw Error("quota"); } })
      .update((history) => addPlan(history, generatePlan(planInput())))).toThrow("quota");
    expect(planSchema.safeParse({ ...generatePlan(planInput()), suggestedAQI: 45 }).success).toBe(false);
  });
});
