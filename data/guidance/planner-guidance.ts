import type { Category } from "@/lib/profile/model";

const who = {
  organization: "World Health Organization",
  url: "https://www.who.int/news-room/questions-and-answers/item/air-pollution-personal-interventions-and-risk-communication",
};
const cpcb = {
  organization: "Central Pollution Control Board",
  url: "https://airquality.cpcb.gov.in/AQI_India/",
};

type Guidance = {
  category: "adaptation" | "support" | "feasibility";
  activities: readonly Category[];
  evidence: "elevated" | "general";
  title: string;
  rationale: string;
  condition: string;
  benefit: string;
  limitation: string;
  source: { organization: string; url: string } | null;
};

export const guidanceVersion = "2026-11-29.1";
export const guidance = {
  "indoor-exercise": {
    category: "adaptation", activities: ["exercise", "walking", "recreation"], evidence: "elevated",
    title: "Consider a suitable indoor version",
    rationale: "A flexibility option for outdoor activity when the available regional estimate indicates elevated pollution.",
    condition: "Use this option only if you have access to a suitable indoor space with lower pollution and the activity still works for you.",
    benefit: "Potentially less outdoor exposure while staying active.",
    limitation: "AirWise cannot verify indoor air, space availability, or your individual exposure.", source: who,
  },
  "lighter-activity": {
    category: "adaptation", activities: ["exercise", "walking", "recreation"], evidence: "general",
    title: "Keep a lower-exertion option in mind",
    rationale: "Your flexible outdoor activity can stay in your routine while you consider its intensity.",
    condition: "If reliable local conditions or advice indicate elevated pollution, consider an easier version or shorten only the optional outdoor portion if feasible.",
    benefit: "Potentially less unnecessary outdoor exposure while preserving physical activity.",
    limitation: "Personal exposure, indoor air and a lower-pollution hour cannot be determined here.", source: who,
  },
  "commitment-wait": {
    category: "support", activities: ["school", "work"], evidence: "general",
    title: "Keep the commitment and limit optional outdoor waiting",
    rationale: "Your school or work commitment stays as entered. Waiting is a separate choice when your venue allows it.",
    condition: "If local conditions warrant it, use a suitable waiting area only if access and the commitment allow.",
    benefit: "Potentially less unnecessary outdoor exposure.",
    limitation: "AirWise cannot verify venue access or air inside the venue.", source: who,
  },
  "occupational-break": {
    category: "support", activities: ["work"], evidence: "general",
    title: "Check permitted breaks and workplace guidance",
    rationale: "Your outdoor work can involve unavoidable exposure. Your shift remains as entered.",
    condition: "Follow employer or occupational-health instructions. Use an approved break area only if it is available and permitted.",
    benefit: "Avoiding optional exposure during permitted breaks.",
    limitation: "Worksite conditions, permitted breaks and protective equipment are unverified.", source: who,
  },
  "trip-option": {
    category: "adaptation", activities: ["commute"], evidence: "general",
    title: "Check a transport option you already have",
    rationale: "You indicated some transport flexibility and an available alternative to a private vehicle.",
    condition: "If your available option is shared or public transport, confirm it fits your trip, access needs, waiting exposure and budget before choosing it. Keep the original trip if it does not fit.",
    benefit: "Potentially less private vehicle travel.",
    limitation: "AirWise has no routes, fares, occupancy or mode-specific exposure data.", source: null,
  },
  "avoid-idling": {
    category: "support", activities: ["commute"], evidence: "general",
    title: "Avoid unnecessary idling when parked",
    rationale: "Your commute uses a private car. Where feasible, reducing avoidable idling limits exhaust during waits.",
    condition: "Consider this only when safely parked, where local rules and vehicle instructions allow.",
    benefit: "Avoidance of unnecessary emissions.",
    limitation: "AirWise does not estimate emission savings or personal exposure.",
    source: { organization: "US Environmental Protection Agency", url: "https://www.epa.gov/smartway/idle-reduction" },
  },
  "combine-errands": {
    category: "feasibility", activities: ["shopping", "errands"], evidence: "general",
    title: "Look for optional errands you could combine",
    rationale: "Two flexible shopping or errand slots in this plan may offer a chance to avoid a separate trip.",
    condition: "Combine only nonessential stops if locations and access allow. Keep medical, caregiving and other essential errands as entered.",
    benefit: "Potentially fewer separate trips and less disruption.",
    limitation: "AirWise cannot verify destinations or confirm any errand is optional.", source: null,
  },
  "avoid-optional-smoke": {
    category: "support", activities: ["cooking"], evidence: "general",
    title: "Leave out optional indoor smoke sources",
    rationale: "Cooking can coincide with other smoke sources. Skipping optional incense or smoking indoors can reduce added smoke.",
    condition: "Keep necessary cooking and existing safety practices. Consider this only if an optional smoke source is present.",
    benefit: "Potentially less exposure to indoor smoke sources.",
    limitation: "AirWise has no indoor readings or measurements of any benefit.", source: who,
  },
} as const satisfies Record<string, Guidance>;

export const guidanceIds = Object.keys(guidance) as [GuidanceId, ...GuidanceId[]];
export type GuidanceId = keyof typeof guidance;

export const localGuidance = cpcb;
