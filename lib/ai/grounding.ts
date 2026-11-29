import { answerSchema, selectionSchema, type AssistantAnswer, type AssistantSelection, type GroundedContext, type ProviderStatus } from "./contract";

export function validateSelection(value: unknown, context: GroundedContext): AssistantSelection | null {
  if (!context.demo || context.state === "safety" || context.state === "unsupported") return null;
  const parsed = selectionSchema.safeParse(value);
  if (!parsed.success || parsed.data.contextId !== context.id || parsed.data.intent !== context.intent) return null;
  const allowed = new Set(context.cards.map(({ id }) => id));
  const selected = new Set(parsed.data.cardIds);
  return parsed.data.cardIds.every((id) => allowed.has(id)) && context.required.every((id) => selected.has(id))
    ? parsed.data : null;
}

export function renderAnswer(context: GroundedContext, provider: ProviderStatus = "local", choice?: AssistantSelection): AssistantAnswer {
  const verified = choice ? validateSelection(choice, context) : null;
  const cards = verified ? verified.cardIds.map((id) => context.cards.find((card) => card.id === id)!) : context.cards;
  return answerSchema.parse({
    schemaVersion: 1, intent: context.intent, source: verified ? "gemini" : "rules", state: context.state,
    provider: verified ? "assisted" : choice ? "malformed" : provider, style: verified?.style ?? "summary",
    cards, routes: context.routes, demo: context.demo,
  });
}
