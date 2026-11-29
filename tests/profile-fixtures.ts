import type { RoutineActivity, UserProfile } from "@/lib/profile/model";

export const activity: RoutineActivity = {
  id: "00000000-0000-4000-8000-000000000001",
  label: "School drop-off",
  category: "school",
  start: "07:45",
  duration: 30,
  days: ["mon", "fri"],
  setting: "outdoor",
  schedule: "fixed",
};

export const profile: UserProfile = {
  cityId: "delhi",
  timeZone: "Asia/Kolkata",
  lifestyle: { role: "caregiver", interests: ["walking"] },
  routine: [activity],
  transport: { mode: "public", distanceKm: 6.25, daysPerWeek: 4, alternatives: "no", flexibility: "some" },
  household: { housing: "flat", cooking: "electric", purifier: "na", ventilation: "windows", effort: "minimal" },
  budget: "low",
};

export const memoryStorage = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
};
