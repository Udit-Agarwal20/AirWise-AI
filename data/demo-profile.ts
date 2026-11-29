import { profileSchema } from "@/lib/profile/model";
import type { StoredProfile } from "@/lib/profile/repository";

export const demoProfile: StoredProfile = {
  revision: "557ca4d0-8003-4305-8403-cf7ad85a18fd",
  profile: profileSchema.parse({
    cityId: "delhi",
    timeZone: "Asia/Kolkata",
    lifestyle: { role: "professional", interests: ["exercise"] },
    routine: [
      { id: "8d46bceb-9191-45b2-aab9-9bbc301c4601", label: "Work shift", category: "work", start: "09:30",
        duration: 450, days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], setting: "indoor", schedule: "fixed" },
      { id: "8d46bceb-9191-45b2-aab9-9bbc301c4602", label: "Evening walk", category: "walking", start: "18:15",
        duration: 35, days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], setting: "outdoor", schedule: "flexible" },
    ],
    transport: { mode: "car", distanceKm: 10, daysPerWeek: 5, alternatives: "unknown", flexibility: "some" },
    household: { housing: "flat", cooking: "gas", purifier: "unknown" },
    budget: "low",
  }),
};
