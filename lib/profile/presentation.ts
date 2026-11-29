import { findCity } from "@/data/cities";
import {
  availabilityOptions, budgetOptions, categoryOptions, cookingOptions, effortOptions, flexibilityOptions,
  housingOptions, lifestyleOptions, modeOptions, travels, ventilationOptions, type ProfileDraft, type UserProfile,
} from "./model";

export const unspecified = "Not specified";

export function profileSections(profile: UserProfile) {
  return {
    location: [
      { label: "City", value: findCity(profile.cityId)?.name ?? unspecified },
      { label: "Time zone", value: profile.timeZone },
    ],
    lifestyle: [
      { label: "Typical day", value: profile.lifestyle.role ? lifestyleOptions[profile.lifestyle.role] : unspecified },
      { label: "Activity interests", value: profile.lifestyle.interests.map((interest) => categoryOptions[interest]).join(", ") || unspecified },
    ],
    transport: transportDetails(profile),
    household: householdDetails(profile),
  };
}

export function transportDetails(profile: Pick<UserProfile, "transport"> | undefined) {
  const { mode, distanceKm, daysPerWeek, alternatives, flexibility } = profile?.transport ?? {};
  const details = [{ label: "Usual commute mode", value: mode ? modeOptions[mode] : unspecified }];
  if (travels(mode)) {
    details.push(
      { label: "One-way commute distance", value: distanceKm === undefined ? unspecified : `${distanceKm} km` },
      { label: "Commute days per week", value: daysPerWeek === undefined ? unspecified : String(daysPerWeek) },
      { label: "Alternative transport availability", value: alternatives ? availabilityOptions[alternatives] : unspecified },
      { label: "Flexibility to change transport", value: flexibility ? flexibilityOptions[flexibility] : unspecified },
    );
  }
  return details;
}

export function householdDetails(profile: Pick<UserProfile, "household" | "budget"> | undefined) {
  const { housing, cooking, purifier, ventilation, effort, activityFlexibility } = profile?.household ?? {};
  return [
    { label: "Housing type", value: housing ? housingOptions[housing] : unspecified },
    { label: "Cooking method", value: cooking ? cookingOptions[cooking] : unspecified },
    { label: "Air purifier", value: purifier ? availabilityOptions[purifier] : unspecified },
    { label: "Ventilation options", value: ventilation ? ventilationOptions[ventilation] : unspecified },
    { label: "Preferred effort", value: effort ? effortOptions[effort] : unspecified },
    { label: "Ability to change activities", value: activityFlexibility ? flexibilityOptions[activityFlexibility] : unspecified },
    { label: "Budget preference", value: profile?.budget ? budgetOptions[profile.budget] : unspecified },
  ];
}

export function routineSummary(routine: ProfileDraft["routine"]) {
  const fixed = routine.filter(({ schedule }) => schedule === "fixed").length;
  return { total: routine.length, fixed, flexible: routine.length - fixed };
}
