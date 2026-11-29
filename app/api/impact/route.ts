import { z } from "zod";
import { findCity } from "@/data/cities";
import { jsonBody, reply, sameOrigin } from "@/lib/account/server";
import { getAirQuality } from "@/lib/air-quality/service";
import { scenarioSchema } from "@/lib/impact/contract";
import { estimateEmissions } from "@/lib/impact/emissions";
import { estimateExposure, exposureSchema } from "@/lib/impact/exposure";

export const dynamic = "force-dynamic";
let windowStart = 0;
let requests = 0;

const requestSchema = z.strictObject({ scenario: scenarioSchema.optional(), exposure: exposureSchema.optional() })
  .refine(({ scenario, exposure }) => (!!scenario || !!exposure) && !scenario?.revision && !scenario?.comparisonId);

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: { code: "ORIGIN", message: "Use the same-origin AirWise workspace." } }, 403);
  const minute = Math.floor(Date.now() / 60_000);
  if (windowStart !== minute) { windowStart = minute; requests = 0; }
  if (++requests > 90) return reply({ error: { code: "RATE_LIMITED", message: "Retry in a minute." } }, 429);
  const result = requestSchema.safeParse(await jsonBody(request, 8192));
  if (!result.success) return reply({ error: { code: "INVALID", message: "Provide a valid standalone scenario or outdoor proxy input." } }, 400);
  const { scenario, exposure } = result.data;
  const city = exposure?.source === "regional" ? findCity(exposure.cityId) : undefined;
  const reference = city ? await getAirQuality(city).catch(() => null) : null;
  const now = Date.now();
  return reply({ emissions: scenario ? estimateEmissions(scenario, { now }) : null,
    outdoorProxy: exposure ? estimateExposure(exposure, reference, now) : null });
}
