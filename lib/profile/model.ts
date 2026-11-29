import { z } from "zod";
import { defaultTimeZone, findCity, type CityId } from "@/data/cities";

export const lifestyleOptions = {
  student: "Student", professional: "Working professional", remote: "Remote worker",
  outdoor: "Outdoor worker", caregiver: "Household caregiver", retired: "Retired",
  other: "Other", private: "Prefer not to specify",
} as const;

export const categoryOptions = {
  school: "School or college", work: "Work", commute: "Commute", exercise: "Exercise",
  walking: "Walking", shopping: "Shopping", cooking: "Cooking", errands: "Household errands",
  recreation: "Recreation", other: "Other",
} as const;

export const dayOptions = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday",
  sat: "Saturday", sun: "Sunday",
} as const;

export const settingOptions = { indoor: "Indoor", outdoor: "Outdoor" } as const;
export const scheduleOptions = { fixed: "Fixed", flexible: "Flexible" } as const;

export const modeOptions = {
  walk: "Walking", cycle: "Cycling", public: "Public transportation", car: "Private car",
  motorcycle: "Motorcycle or scooter", shared: "Shared transportation", remote: "Work from home",
  mixed: "Mixed transportation", other: "Other", none: "I do not commute",
} as const;

export const availabilityOptions = { yes: "Yes", no: "No", unknown: "Unsure", na: "Not applicable" } as const;
export const flexibilityOptions = { fixed: "Usually fixed", some: "Some flexibility", flexible: "Easy to change", unknown: "Unsure", na: "Not applicable" } as const;

export const housingOptions = { flat: "Apartment", house: "House", shared: "Shared accommodation", other: "Other", unknown: "Unsure", na: "Not applicable" } as const;
export const cookingOptions = { gas: "Gas", electric: "Electric or induction", solid: "Solid fuel", mixed: "Mixed methods", other: "Other", unknown: "Unsure", na: "Not applicable" } as const;
export const ventilationOptions = { windows: "Windows or doors", exhaust: "Exhaust or mechanical ventilation", mixed: "Both", limited: "Limited ventilation options", unknown: "Unsure", na: "Not applicable" } as const;
export const budgetOptions = { free: "Free options only", low: "Low cost", moderate: "Moderate", flexible: "Flexible", unknown: "Unsure", na: "Not applicable" } as const;
export const effortOptions = { minimal: "Quick, simple changes", moderate: "Some effort is fine", flexible: "Varies by activity", unknown: "Unsure", na: "Not applicable" } as const;

function enumKeys<T extends Record<string, string>>(options: T) {
  return z.enum(Object.keys(options) as Extract<keyof T, string>[]);
}

export const daySchema = enumKeys(dayOptions);
export const categorySchema = enumKeys(categoryOptions);
export type Day = z.infer<typeof daySchema>;
export type Category = z.infer<typeof categorySchema>;

export const cityIdSchema = z.custom<CityId>(
  (value) => typeof value === "string" && !!findCity(value),
  "Select a supported city.",
);

const isTimeZone = (value: string) => {
  if (!/^(UTC|[A-Za-z_]+(?:\/[A-Za-z_][A-Za-z0-9_+-]*)+)$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en-IN", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const locationSchema = z.strictObject({
  cityId: cityIdSchema,
  timeZone: z.string().trim().max(80).refine(isTimeZone, "Enter an IANA time zone such as Asia/Kolkata."),
});

export const lifestyleSchema = z.strictObject({
  role: enumKeys(lifestyleOptions).optional(),
  interests: z.array(categorySchema).max(10).refine((items) => new Set(items).size === items.length, "Activity interests must be unique."),
});

export const maxActivities = 50;
export const routineActivitySchema = z.strictObject({
  id: z.uuid(),
  label: z.string().trim().min(1, "Enter an activity label.").max(60, "Use 60 characters or fewer."),
  category: categorySchema,
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid start time."),
  duration: z.number({ error: "Enter a duration from 1 to 1,440 minutes." }).int("Use whole minutes.").min(1, "Enter at least 1 minute.").max(1440, "Enter no more than 1,440 minutes."),
  days: z.array(daySchema).min(1, "Select at least one day.").max(7).refine((days) => new Set(days).size === days.length, "Select each day only once."),
  setting: enumKeys(settingOptions),
  schedule: enumKeys(scheduleOptions),
  constraint: z.string().trim().max(160, "Use 160 characters or fewer.").optional(),
});

export const routineSchema = z.array(routineActivitySchema).max(maxActivities)
  .refine((items) => new Set(items.map(({ id }) => id)).size === items.length, "Activity identifiers must be unique.");

export const travels = (mode: keyof typeof modeOptions | undefined) =>
  mode !== undefined && mode !== "none" && mode !== "remote";

export const transportationSchema = z.strictObject({
  mode: enumKeys(modeOptions).optional(),
  distanceKm: z.number({ error: "Enter a valid distance in kilometres." }).min(0, "Distance must be zero or more.").max(500, "Enter 500 km or less.").refine(
    (value) => Number(value.toFixed(2)) === value, "Use up to two decimal places.",
  ).optional(),
  daysPerWeek: z.number({ error: "Enter days per week as a number." }).int("Use a whole number of days.").min(0, "Enter at least 0 days.").max(7, "Enter at most 7 days.").optional(),
  alternatives: enumKeys(availabilityOptions).optional(),
  flexibility: enumKeys(flexibilityOptions).optional(),
}).superRefine(({ mode, ...details }, context) => {
  if (!travels(mode) && Object.values(details).some((value) => value !== undefined)) {
    context.addIssue({ code: "custom", path: ["mode"], message: "Choose a commuting mode to enter commute details." });
  }
});

export const householdSchema = z.strictObject({
  housing: enumKeys(housingOptions).optional(),
  cooking: enumKeys(cookingOptions).optional(),
  purifier: enumKeys(availabilityOptions).optional(),
  ventilation: enumKeys(ventilationOptions).optional(),
  effort: enumKeys(effortOptions).optional(),
  activityFlexibility: enumKeys(flexibilityOptions).optional(),
});

export const profileSchema = locationSchema.extend({
  lifestyle: lifestyleSchema,
  routine: routineSchema,
  transport: transportationSchema,
  household: householdSchema,
  budget: enumKeys(budgetOptions).optional(),
});

export type UserProfile = z.infer<typeof profileSchema>;
export type Lifestyle = UserProfile["lifestyle"];
export type Transport = UserProfile["transport"];
export type Household = UserProfile["household"];
export type RoutineActivity = z.infer<typeof routineActivitySchema>;

export type ProfileDraft = Omit<UserProfile, "cityId" | "transport"> & {
  cityId: CityId | "";
  transport: Omit<Transport, "distanceKm" | "daysPerWeek"> & { distanceKm: string; daysPerWeek: string };
};

export function createDraft(profile?: UserProfile): ProfileDraft {
  return {
    cityId: profile?.cityId ?? "",
    timeZone: profile?.timeZone ?? defaultTimeZone,
    lifestyle: profile?.lifestyle ?? { interests: [] },
    routine: profile?.routine ?? [],
    transport: {
      ...profile?.transport,
      distanceKm: profile?.transport.distanceKm?.toString() ?? "",
      daysPerWeek: profile?.transport.daysPerWeek?.toString() ?? "",
    },
    household: profile?.household ?? {},
    budget: profile?.budget,
  };
}

export function numericInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

export function draftTransport({ distanceKm, daysPerWeek, ...transport }: ProfileDraft["transport"]) {
  if (!travels(transport.mode)) return { mode: transport.mode };
  return {
    ...transport,
    distanceKm: numericInput(distanceKm),
    daysPerWeek: numericInput(daysPerWeek),
  };
}

export function validateDraft(draft: ProfileDraft) {
  return profileSchema.safeParse({ ...draft, transport: draftTransport(draft.transport) });
}
