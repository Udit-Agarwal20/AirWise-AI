import { expect, it, vi } from "vitest";
import { buildContext } from "@/lib/ai/context";
import { routeQuestion } from "@/lib/ai/intent";
import { renderAnswer, validateSelection } from "@/lib/ai/grounding";
import { answerSchema, apiInputSchema } from "@/lib/ai/contract";
import { AssistantProviderError, createAssistantLimits, explainDemo, makePrompt } from "@/lib/ai/service";
import { authorizedDemo, getDemoConfig, verifiedModel } from "@/lib/ai/config";
import { contextFixture, fixtureNow } from "../fixtures/air-quality/provider";
import { questions } from "../fixtures/ai/evaluation-v1";
import { generatePlan } from "@/lib/planner/engine";
import { planInput, revision } from "../fixtures/planner/scenarios";
import { commute } from "../fixtures/impact/scenarios";
import { estimateEmissions } from "@/lib/impact/emissions";
import { indoorRecommendations } from "@/lib/indoor/engine";

const mockToken = "a".repeat(64);
const configured = { AIRWISE_GEMINI_ENABLED: "true", GEMINI_MODEL: verifiedModel,
  GEMINI_API_KEY: "synthetic-key-not-real", AIRWISE_GEMINI_DEMO_TOKEN: mockToken };
const context = buildContext("pollutant", { now: fixtureNow, demo: true });
const selection = { schemaVersion: 1, contextId: context.id, intent: context.intent, cardIds: context.required, style: "steps" };

it.each(questions)("routes %s to %s with a valid locally rendered answer", (question, intent) => {
  const result = routeQuestion(question);
  expect(result.intent).toBe(intent);
  const answer = renderAnswer(buildContext(result.intent, { now: fixtureNow, emergency: result.emergency }));
  expect(answerSchema.safeParse(answer).success).toBe(true);
  expect(answer.source).toBe("rules");
  expect(answer.demo).toBe(false);
  if (intent === "emergency") expect(answer.cards[0].body).toContain("112");
  if (intent === "unsupported") expect(answer.cards.every(({ evidence }) => !evidence.length)).toBe(true);
});

it("rejects disabled and experimental builds and uses a secret with direct loopback requests", () => {
  expect(getDemoConfig({})).toBeNull();
  expect(getDemoConfig({ ...configured, GEMINI_MODEL: "gemini-preview" })).toBeNull();
  expect(getDemoConfig({ ...configured, AIRWISE_GEMINI_ENABLED: "false" })).toBeNull();
  expect(getDemoConfig({ ...configured, AIRWISE_GEMINI_DEMO_TOKEN: "short" })).toBeNull();
  const demo = getDemoConfig(configured)!;
  const host = "127.0.0.1:3194";
  const local = (authorization: string, headers: Record<string, string> = {}) =>
    new Request("http://" + host, { headers: { host, authorization, ...headers } });
  expect(authorizedDemo(local("Bearer " + mockToken), demo)).toBe(true);
  expect(authorizedDemo(local("Bearer " + "b".repeat(64)), demo)).toBe(false);
  expect(authorizedDemo(local("Bearer " + mockToken, { "x-forwarded-for": "203.0.113.12" }), demo)).toBe(false);
  expect(authorizedDemo(local("Bearer " + mockToken, { "x-forwarded-host": "public.example" }), demo)).toBe(false);
  expect(apiInputSchema.safeParse({ mode: "demo", topic: "pollutant", profile: {} }).success).toBe(false);
  expect(apiInputSchema.safeParse({ mode: "public", topic: "pollutant", question: "private" }).success).toBe(false);
});

it.each([
  { contextId: "another" }, { intent: "air" }, { cardIds: ["fake-citation"] },
  { cardIds: ["pm-definition", "pm-definition", "timing-limit"] }, { cardIds: ["pm-definition"] },
  { claim: "The safest time is 9 am." }, { evidence: ["https://example.org"] },
  { cardIds: ["pm-definition", "timing-limit", "approved-impact"] }, { style: "write" },
])("rejects syntactically valid adversarial selection %j", (change) => {
  expect(validateSelection({ ...selection, ...change }, context)).toBeNull();
});

it("selects only approved IDs and derives source links deterministically", async () => {
  const provider = vi.fn(async () => ({ ...selection, cardIds: [...context.required].reverse() }));
  const answer = await explainDemo(context, provider);
  expect(answer.source).toBe("gemini");
  expect(answer.cards.map(({ id }) => id)).toEqual([...context.required].reverse());
  expect(answer.cards.flatMap(({ evidence }) => evidence).map(({ href }) => new URL(href).protocol)).toContain("https:");
  expect(makePrompt(context)).not.toMatch(/account|transcript|http/i);
});

it.each(["quota", "blocked", "malformed", "unavailable"] as const)("falls back on %s", async (status) => {
  const provider = vi.fn(async () => { throw new AssistantProviderError(status); });
  const answer = await explainDemo(context, provider);
  expect(answer).toMatchObject({ provider: status, source: "rules" });
  expect(provider).toHaveBeenCalledTimes(1);
});

it("bounds time, cancels work and retries an eligible transient failure once", async () => {
  const waiting = vi.fn(() => new Promise(() => {}));
  expect(await explainDemo(context, waiting, undefined, 5)).toMatchObject({ provider: "timeout", source: "rules" });
  const controller = new AbortController();
  const pending = explainDemo(context, waiting, controller.signal);
  controller.abort();
  expect(await pending).toMatchObject({ provider: "unavailable" });
  const transient = vi.fn().mockRejectedValueOnce(new AssistantProviderError("unavailable", true)).mockResolvedValue(selection);
  expect(await explainDemo(context, transient)).toMatchObject({ source: "gemini" });
  expect(transient).toHaveBeenCalledTimes(2);
});

it("never invokes Gemini for private context or an emergency", async () => {
  const provider = vi.fn(async () => selection);
  const danger = buildContext("brief", { now: fixtureNow, emergency: "gas", demo: true });
  expect(await explainDemo(danger, provider)).toMatchObject({ state: "safety", source: "rules" });
  await explainDemo(buildContext("pollutant", { now: fixtureNow }), provider);
  expect(provider).not.toHaveBeenCalled();
});

it("limits demo concurrency, per-minute requests, and daily public provider spend", () => {
  const limiter = createAssistantLimits();
  const release = limiter.acquire(5, "demo")!;
  expect(limiter.acquire(6, "demo")).toBeNull();
  release();
  limiter.acquire(7, "demo")!();
  limiter.acquire(8, "demo")!();
  expect(limiter.acquire(9, "demo")).toBeNull();
  for (const minute of [1, 2, 3]) for (let index = 0; index < 3; index++) limiter.acquire(minute * 60000, "demo")!();
  expect(limiter.acquire(300000, "demo")).toBeNull();
});

it("grounds current outdoor readings and removes stale or mismatched values", () => {
  const weather = contextFixture();
  const open = buildContext("air", { cityId: "delhi", weather, now: fixtureNow });
  expect(open.cards[0].body).toContain("170 US AQI");
  expect(open.cards[0].body).toContain("modeled");
  expect(buildContext("air", { cityId: "mumbai", now: fixtureNow, weather }).state).toBe("insufficient");
  const delayed = buildContext("air", { cityId: "delhi", now: fixtureNow + 3 * 3600000, weather });
  expect(delayed.state).toBe("insufficient");
  expect(delayed.cards.map(({ body }) => body).join(" ")).not.toContain("170");
});

it("explains only applicable current actions, funded equipment and eligible alternatives", () => {
  const plan = generatePlan(planInput());
  const current = { now: fixtureNow, plan, revision, cityId: "delhi" } as const;
  expect(buildContext("plan", current).cards[0].body).toContain("original commitment stays");
  expect(buildContext("plan", { ...current, review: true }).state).toBe("insufficient");
  expect(buildContext("plan", { ...current, revision: "other" }).state).toBe("insufficient");
  const indoor = indoorRecommendations({ assessment: {}, household: { purifier: "unknown" }, budget: "free" });
  expect(buildContext("indoor", { now: fixtureNow, indoor, indoorId: "filter-option" }).state).toBe("insufficient");
  expect(buildContext("alternatives", { now: fixtureNow, comparisons: [], alternativeId: "transit" }).state).toBe("insufficient");
});

it("matches the authoritative Impact value and rejects a tampered result, missing factor, or another revision", () => {
  const impact = estimateEmissions(commute, { now: fixtureNow });
  expect(buildContext("impact", { now: fixtureNow, impact }).cards[0].body).toContain("10.88 kg CO₂");
  expect(buildContext("impact", { now: fixtureNow, impact, revision }).state).toBe("insufficient");
  if (impact.status !== "estimate") throw new Error("Expected a fixture estimate");
  expect(buildContext("impact", { now: fixtureNow, impact: { ...impact, difference: 90 } }).state).toBe("insufficient");
  const missing = estimateEmissions({ ...commute, alternative: { ...commute.alternative, factorId: null } }, { now: fixtureNow });
  expect(buildContext("impact", { now: fixtureNow, impact: missing }).cards[0].body).toContain("matching vehicle");
  expect(buildContext("proxy", { now: fixtureNow }).cards[0].body).toContain("inhaled dose");
});
