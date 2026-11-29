import { describe, expect, it } from "vitest";
import { cities, findCity } from "@/data/cities";
import { cityIdSchema, createDraft, profileSchema, routineActivitySchema, transportationSchema, validateDraft } from "@/lib/profile/model";
import { routineOverlaps } from "@/lib/profile/routine";
import { routineSummary } from "@/lib/profile/presentation";
import { activity, profile } from "../profile-fixtures";

describe("profile validation", () => {
  it("accepts a complete or minimal profile and rejects extra sensitive fields", () => {
    expect(profileSchema.parse(profile)).toEqual(profile);
    expect(validateDraft({ ...createDraft(), cityId: "delhi" }).success).toBe(true);
    expect(validateDraft(createDraft()).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, sensitivity: true }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, household: { exactAddress: "Example" } }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, lifestyle: undefined }).success).toBe(false);
  });

  it("validates safe city identifiers and a real IANA zone", () => {
    expect(cities).toHaveLength(17);
    expect(new Set(cities.map(({ id }) => id)).size).toBe(17);
    for (const city of cities) {
      expect(cityIdSchema.parse(city.id)).toBe(city.id);
      expect(city.latitude).toBeGreaterThan(7);
      expect(city.latitude).toBeLessThan(38);
      expect(city.longitude).toBeGreaterThan(67);
      expect(city.longitude).toBeLessThan(98);
      expect(city.timeZone).toBe("Asia/Kolkata");
    }
    expect(findCity("delhi")?.geoNamesId).toBe(1273294);
    expect(cityIdSchema.safeParse("unsupported").success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, timeZone: "Asia/Example" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, timeZone: "UTC" }).success).toBe(true);
  });

  it.each([-1, Infinity, NaN, 500.01, 1.123, "3km"])("rejects invalid commute distance %s", (distanceKm) => {
    expect(transportationSchema.safeParse({ mode: "car", distanceKm }).success).toBe(false);
  });

  it("accepts absent and zero distance and validates applicable fields and frequency", () => {
    expect(transportationSchema.safeParse({ mode: "walk", distanceKm: 0, daysPerWeek: 0 }).success).toBe(true);
    expect(transportationSchema.safeParse({ mode: "car", daysPerWeek: 8 }).success).toBe(false);
    expect(transportationSchema.safeParse({ mode: "remote", distanceKm: 4 }).success).toBe(false);
    expect(transportationSchema.safeParse({ mode: "none" }).success).toBe(true);
    expect(validateDraft({ ...createDraft(profile), transport: { mode: "car", distanceKm: "1e2", daysPerWeek: "" } }).success).toBe(false);
  });
});

describe("routine validation", () => {
  it("preserves fixed and flexible commitments and rejects duplicate activity IDs", () => {
    const flexible = { ...activity, id: "00000000-0000-4000-8000-000000000002", schedule: "flexible" } as const;
    const valid = profileSchema.parse({ ...profile, routine: [activity, flexible] });
    expect(routineSummary(valid.routine)).toEqual({ total: 2, fixed: 1, flexible: 1 });
    expect(profileSchema.safeParse({ ...profile, routine: [activity, activity] }).success).toBe(false);
  });

  it.each([{ start: "25:00" }, { start: "8:00" }, { duration: 0 }, { duration: 0.5 }, { duration: 1441 }, { duration: Infinity }, { days: [] }, { days: ["mon", "mon"] }])(
    "rejects invalid slot fields %o", (fields) => expect(routineActivitySchema.safeParse({ ...activity, ...fields }).success).toBe(false),
  );

  it("warns across midnight and across the week boundary, with no warning for adjacent intervals", () => {
    const night = { ...activity, start: "23:30", duration: 90, days: ["sun"] } satisfies typeof activity;
    const early = { ...activity, id: "00000000-0000-4000-8000-000000000002", start: "00:40", days: ["mon"] } satisfies typeof activity;
    expect(routineOverlaps([night, early])).toEqual([[night, early]]);
    expect(routineOverlaps([night, { ...early, start: "01:00" }])).toEqual([]);
  });
});
