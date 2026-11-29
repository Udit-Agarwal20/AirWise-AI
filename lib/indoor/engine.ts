import { z } from "zod";
import { indoorGuidance, indoorIds, type IndoorId } from "@/data/guidance/indoor-guidance";
import { householdSchema, profileSchema } from "@/lib/profile/model";

export const answerLabels = { unknown: "Unknown", yes: "Yes", no: "No", na: "Not applicable", private: "Prefer not to answer" } as const;
const answer = z.enum(["unknown", "yes", "no", "na", "private"]);
export const assessmentFields = {
  exhaust: "Kitchen exhaust vents outdoors", smoking: "Indoor tobacco smoke", incense: "Optional incense or candles",
  dust: "Dust-generating activities", heating: "Smoke-generating heating", damp: "Visible dampness",
  waste: "Open waste burning", purchase: "Equipment purchase is feasible",
} as const;
export const assessmentSchema = z.strictObject({
  exhaust: answer.optional(), smoking: answer.optional(), incense: answer.optional(), dust: answer.optional(),
  heating: answer.optional(), damp: answer.optional(), waste: answer.optional(), purchase: answer.optional(),
  purifierType: z.enum(["unknown", "mechanical", "other", "na", "private"]).optional(),
  filterCurrent: answer.optional(),
  emergency: z.enum(["gas", "co", "fire", "combustion"]).optional(),
});
export type Assessment = z.infer<typeof assessmentSchema>;

const inputSchema = z.strictObject({ assessment: assessmentSchema, household: householdSchema, budget: profileSchema.shape.budget });
type Input = z.infer<typeof inputSchema>;
const recommendationSchema = z.strictObject({ id: z.enum(indoorIds), applicability: z.enum(["applicable", "conditional"]) });
const outputSchema = z.strictObject({
  version: z.literal(1),
  emergency: z.enum(["gas", "co", "fire", "combustion"]).nullable(),
  recommendations: z.array(recommendationSchema).max(indoorIds.length),
});
export type IndoorResult = z.infer<typeof outputSchema>;

function applies(id: IndoorId, { assessment: a, household: h, budget }: Input) {
  const purchase = a.purchase === "yes" && (budget === "moderate" || budget === "flexible");
  switch (id) {
    case "smoke": return a.smoking === "yes";
    case "fragrance": return a.incense === "yes";
    case "heating": return a.heating === "yes";
    case "waste": return a.waste === "yes";
    case "solid": return h.cooking === "solid" || h.cooking === "mixed";
    case "gas": return h.cooking === "gas";
    case "electric": return h.cooking === "electric";
    case "exhaust": return a.exhaust === "yes";
    case "ventilation": return true;
    case "particles": return h.purifier === "yes" && a.purifierType === "mechanical";
    case "purifier-check": return h.purifier === "yes" && a.purifierType !== "mechanical";
    case "filter-care": return h.purifier === "yes" && a.filterCurrent !== "yes" && a.filterCurrent !== "na";
    case "dust": return a.dust === "yes";
    case "moisture": return a.damp === "yes" && ["low", "moderate", "flexible"].includes(budget ?? "");
    case "moisture-report": return a.damp === "yes" && !["low", "moderate", "flexible"].includes(budget ?? "");
    case "filter-option": return h.purifier === "no" && purchase;
    case "cleaner-cooking": return h.cooking === "solid" && purchase;
  }
}

function applicability(id: IndoorId): "applicable" | "conditional" {
  const entry = indoorGuidance[id];
  return entry.cost !== "free" || ["ventilation", "solid", "purifier-check", "waste", "particles", "exhaust", "filter-care"].includes(id)
    ? "conditional" : "applicable";
}

export function validateIndoorResult(raw: unknown, input: Input) {
  const checkedInput = inputSchema.safeParse(input);
  const checked = outputSchema.safeParse(raw);
  if (!checkedInput.success || !checked.success) return false;
  const { emergency, recommendations } = checked.data;
  if (emergency !== (input.assessment.emergency ?? null)) return false;
  if (emergency) return recommendations.length === 0;
  return new Set(recommendations.map(({ id }) => id)).size === recommendations.length &&
    recommendations.every(({ id, applicability: status }) => applies(id, checkedInput.data) && status === applicability(id));
}

export function indoorRecommendations(raw: unknown): IndoorResult {
  const input = inputSchema.parse(raw);
  const emergency = input.assessment.emergency ?? null;
  const result: IndoorResult = {
    version: 1, emergency, recommendations: emergency ? [] : indoorIds.filter((id) => applies(id, input))
      .sort((a, b) => indoorGuidance[a].priority - indoorGuidance[b].priority || a.localeCompare(b))
      .map((id) => ({ id, applicability: applicability(id) })),
  };
  return validateIndoorResult(result, input) ? result : { version: 1, emergency, recommendations: [] };
}
