import { findCity } from "@/data/cities";
import { jsonBody, reply, sameOrigin } from "@/lib/account/server";
import { getAirQuality } from "@/lib/air-quality/service";
import { apiInputSchema } from "@/lib/ai/contract";
import { buildContext } from "@/lib/ai/context";
import { authorizedDemo, getDemoConfig } from "@/lib/ai/config";
import { renderAnswer } from "@/lib/ai/grounding";
import { createAssistantLimits, explainDemo } from "@/lib/ai/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const limit = createAssistantLimits();

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Use the same-origin AirWise workspace." }, 403);
  const parsed = apiInputSchema.safeParse(await jsonBody(request, 1024));
  if (!parsed.success) return reply({ error: "Select a supported topic." }, 400);
  const input = parsed.data;
  if (input.mode === "public") {
    if (!limit.acquire(Date.now(), "public")) return reply({ error: "Try again in one minute." }, 429);
    const city = ["air", "brief", "pollutant"].includes(input.topic) ? findCity(input.cityId) : undefined;
    const weather = city ? await getAirQuality(city).catch(() => null) : null;
    return reply(renderAnswer(buildContext(input.topic, { cityId: city?.id, weather, now: Date.now() })));
  }

  const context = buildContext(input.topic, { now: Date.now(), demo: true });
  const configured = getDemoConfig(process.env);
  if (!configured) return reply(renderAnswer(context, "disabled"));
  if (!authorizedDemo(request, configured)) return reply(renderAnswer(context, "unauthorized"), 403);
  const release = limit.acquire(Date.now(), "demo");
  if (!release) return reply(renderAnswer(context, "busy"), 429);
  try {
    const { createGeminiProvider } = await import("@/lib/ai/gemini");
    return reply(await explainDemo(context, createGeminiProvider(configured), request.signal));
  } catch {
    return reply(renderAnswer(context, "unavailable"));
  } finally {
    release();
  }
}
