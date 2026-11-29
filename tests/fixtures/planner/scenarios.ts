import { localDate } from "@/lib/planner/activities";
import { planningProfile } from "@/lib/planner/contract";
import type { RoutineActivity } from "@/lib/profile/model";
import { fixtureNow, contextFixture } from "../air-quality/provider";
import { activity, profile } from "../../profile-fixtures";

export const revision = "00000000-0000-4000-8000-000000000100";
export function slot(index: number, change: Partial<RoutineActivity> = {}): RoutineActivity {
  return { ...activity, id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], ...change };
}

const school = slot(1, { label: "College lab", start: "10:30" });
const exercise = slot(2, { label: "Evening exercise", category: "exercise", schedule: "flexible", start: "17:15" });
const commute = slot(3, { label: "Drive home", category: "commute", schedule: "flexible", start: "18:15" });
const errand = slot(4, { label: "Groceries", category: "shopping", schedule: "flexible", start: "19:15" });
const errand2 = slot(5, { label: "Pick up an order", category: "errands", schedule: "flexible", start: "20:15" });
const cooking = slot(6, { label: "Dinner prep", category: "cooking", setting: "indoor", start: "21:15" });
const work = slot(7, { label: "Work shift", category: "work", start: "12:30", duration: 240 });
const base = { ...profile, transport: {}, household: {} } satisfies typeof profile;

export const personas = {
  student: { ...base, lifestyle: { role: "student", interests: [] }, budget: "free",
    transport: { mode: "walk", alternatives: "no" }, routine: [school, exercise] },
  professional: { ...base, lifestyle: { role: "professional", interests: [] },
    transport: { mode: "car", alternatives: "yes", flexibility: "some" }, routine: [work, commute, errand, errand2] },
  outdoor: { ...base, lifestyle: { role: "outdoor", interests: [] }, budget: "free", routine: [work] },
  caregiver: { ...base, household: { purifier: "no" }, routine: [school, errand, errand2, cooking] },
  remote: { ...base, lifestyle: { role: "remote", interests: [] }, transport: { mode: "remote" },
    routine: [{ ...work, setting: "indoor" }, exercise] },
  outage: { ...base, routine: [school, exercise, cooking] },
} satisfies Record<string, typeof profile>;

export function planInput(persona: keyof typeof personas = "student", now = fixtureNow) {
  const profile = planningProfile(personas[persona]);
  return { profile, cityId: profile.cityId, localDate: localDate(now, profile.timeZone), now, revision,
    environment: persona === "outage" ? null : contextFixture(profile.cityId, now) };
}
