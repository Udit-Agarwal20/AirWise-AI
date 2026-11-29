import { z } from "zod";
import { cityIdSchema } from "@/lib/profile/model";

export const topics = {
  brief: "Daily air brief", air: "Explain today’s air quality", pollutant: "What does PM2.5 mean?",
  plan: "Explain my daily plan", indoor: "Explain my household guidance", alternatives: "Compare my travel options",
  impact: "Explain my emissions estimate", proxy: "What is the outdoor concentration-time proxy?",
  stale: "Why is current data missing?", limits: "Why can’t AirWise give a precise time?",
} as const;
export const topicsSchema = z.enum(Object.keys(topics) as [keyof typeof topics, ...(keyof typeof topics)[]]);
export type Topic = keyof typeof topics;
export type Intent = Topic | "medical" | "emergency" | "unsupported";
const intentSchema = z.enum([...topicsSchema.options, "medical", "emergency", "unsupported"]);
const sourceSchema = z.strictObject({ id: z.string().min(1).max(110), label: z.string().min(1).max(180),
  href: z.url({ protocol: /^https$/ }) });
const cardSchema = z.strictObject({ id: z.string().regex(/^[a-z0-9-]{1,80}$/), title: z.string().min(1).max(160),
  body: z.string().min(1).max(1200), evidence: z.array(sourceSchema).max(6),
});
const routes = z.enum(["dashboard", "plan", "indoor", "alternatives", "impact", "settings", "assistant"]);

export const selectionSchema = z.strictObject({
  schemaVersion: z.literal(1), contextId: z.string().min(1).max(90), intent: topicsSchema,
  cardIds: z.array(z.string().min(1).max(80)).min(1).max(8), style: z.enum(["summary", "steps"]),
}).refine(({ cardIds }) => new Set(cardIds).size === cardIds.length);
export type AssistantSelection = z.infer<typeof selectionSchema>;

export const answerSchema = z.strictObject({
  schemaVersion: z.literal(1), intent: intentSchema, source: z.enum(["rules", "gemini"]),
  state: z.enum(["ready", "insufficient", "safety", "unsupported"]),
  provider: z.enum(["local", "assisted", "disabled", "unauthorized", "busy", "timeout", "quota", "blocked", "malformed", "unavailable"]),
  style: z.enum(["summary", "steps"]), cards: z.array(cardSchema).min(1).max(8),
  routes: z.array(routes).max(4), demo: z.boolean(),
});
export type AssistantAnswer = z.infer<typeof answerSchema>;
export type ProviderStatus = AssistantAnswer["provider"];
export type Card = z.infer<typeof cardSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type GroundedContext = {
  id: string; intent: Intent; state: AssistantAnswer["state"]; cards: Card[];
  required: string[]; routes: AssistantAnswer["routes"]; demo: boolean;
};

export const apiInputSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("public"), topic: topicsSchema, cityId: cityIdSchema.optional() }),
  z.strictObject({ mode: z.literal("demo"), topic: z.enum(["air", "pollutant", "limits", "proxy"]) }),
]);
