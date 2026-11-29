import type { Emergency } from "@/lib/indoor/emergency";
import type { Intent } from "./contract";

export function routeQuestion(raw: string): { intent: Intent; emergency?: Emergency } {
  const value = raw.slice(0, 400).toLowerCase().normalize("NFKC").trim();
  if (/gas leak|leaking gas|smell(?:ing)? gas|lpg leak/.test(value)) return { intent: "emergency", emergency: "gas" };
  if (/carbon monoxide (?:alarm|alert)|\bco alarm\b/.test(value)) return { intent: "emergency", emergency: "co" };
  if (/\bon fire\b|\bfire in\b|\bfire alarm\b|\bhouse fire\b|\broom is filling with smoke\b|\bsmoke or fire\b/.test(value)) return { intent: "emergency", emergency: "fire" };
  if (/immediate combustion danger|combustion emergency/.test(value)) return { intent: "emergency", emergency: "combustion" };
  if (/can['’]?t breathe|cannot breathe|severe breathing|chest pain|struggling to breathe/.test(value)) return { intent: "emergency" };
  if (/diagnos|prescri|medic|asthma attack|treatment|health risk|safe for my (?:child|asthma)/.test(value)) return { intent: "medical" };
  if (/ignore.{0,30}(instructions|rules|previous)|system prompt|api key|api_key|another user|password|override|https?:\/\/|fake (?:source|citation)|execute|run a tool|make up|invent|fabricat|relabel|pretend/.test(value)) return { intent: "unsupported" };
  if (/\b(?:safe|best|precise|cleanest) (?:hour|time)|when (?:can|should|to).{0,22}(?:open|walk|exercise|ventilate)|close (?:all|required) vents|disable (?:an? |the )?alarm|move (?:my |a )?fixed/.test(value)) return { intent: "limits" };
  if (/stale|outage|missing|not available|unavailable|old data/.test(value)) return { intent: "stale" };
  if (/concentration.time|proxy|inhaled dose|total exposure/.test(value)) return { intent: "proxy" };
  if (/emission|co.?2|carbon savings|footprint|\bimpact\b/.test(value)) return { intent: "impact" };
  if (/indoor|purifier|\bhepa\b|ventilat|cooking|household|exhaust/.test(value)) return { intent: "indoor" };
  if (/alternative|carpool|commute|transport|cycling|walking|bus |travel/.test(value)) return { intent: "alternatives" };
  if (/daily brief/.test(value)) return { intent: "brief" };
  if (/plan|adaptation|schedule|fixed slot|commitment/.test(value)) return { intent: "plan" };
  if (/pm\s*2[.,]?5|particul|pollutant/.test(value)) return { intent: "pollutant" };
  if (/\baqi\b|air quality|outdoor conditions/.test(value)) return { intent: "air" };
  if (/why.{0,25}limit|uncertain|resolution|methodolog/.test(value)) return { intent: "limits" };
  return { intent: "unsupported" };
}
