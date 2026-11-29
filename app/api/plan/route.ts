import { findCity } from "@/data/cities";
import { jsonBody, reply, sameOrigin, sessionMissing, supabaseServer } from "@/lib/account/server";
import { getAirQuality } from "@/lib/air-quality/service";
import { localDate, shiftDate } from "@/lib/planner/activities";
import { planningProfile, requestSchema } from "@/lib/planner/contract";
import { generatePlan, PlanError } from "@/lib/planner/engine";
import { storedProfileSchema } from "@/lib/profile/cloud-contract";

export const dynamic = "force-dynamic";
let timeWindow = 0;
let count = 0;

function fail(code: string, message: string, status: number) {
  return reply({ error: { code, message, retryable: status === 429 || status >= 500 } }, status);
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("ORIGIN", "Use the AirWise workspace to generate a plan.", 403);
  const window = Math.floor(Date.now() / 60_000);
  if (timeWindow !== window) { timeWindow = window; count = 0; }
  if (++count > 90) return fail("RATE_LIMITED", "Too many requests. Try again in a minute.", 429);
  const parsed = requestSchema.safeParse(await jsonBody(request, 65536));
  if (!parsed.success) return fail("INVALID_REQUEST", "The planning request could not be validated.", 400);

  try {
    const input = parsed.data;
    let profile;
    if (input.scope === "account") {
      const server = await supabaseServer(request);
      if (!server) return fail("ACCOUNT_UNAVAILABLE", "The account connection is unavailable.", 503);
      const { data, error } = await server.client.auth.getUser();
      if (error && !sessionMissing(error)) return fail("ACCOUNT_UNAVAILABLE", "The account connection is unavailable.", 503);
      if (!data.user || data.user.id !== request.headers.get("x-airwise-account")) {
        return fail("AUTHENTICATION", "Your account session changed. Sign in again.", 401);
      }
      const response = await server.client.rpc("airwise_get_profile");
      if (response.error) return fail("ACCOUNT_UNAVAILABLE", "The saved profile could not be reached.", 503);
      const saved = storedProfileSchema.safeParse(response.data);
      if (!saved.success || saved.data.revision !== input.revision) {
        return fail("PROFILE_CHANGED", "Refresh the saved profile before generating a plan.", 409);
      }
      profile = planningProfile(saved.data.profile);
    } else {
      profile = input.profile;
    }
    const city = findCity(input.cityId);
    if (!city || city.id !== profile.cityId) throw new PlanError("CITY_MISMATCH");
    const today = localDate(Date.now(), profile.timeZone);
    if (input.localDate < shiftDate(today, -31) || input.localDate > shiftDate(today, 31)) throw new PlanError("INVALID_DATE");
    const environment = await getAirQuality(city).catch(() => null);
    return reply(generatePlan({ revision: input.revision, cityId: city.id, localDate: input.localDate,
      profile, now: Date.now(), environment }));
  } catch (error) {
    if (error instanceof PlanError && error.code === "CITY_MISMATCH") {
      return fail(error.code, "Use the saved profile city to generate a personalized plan.", 409);
    }
    if (error instanceof PlanError && error.code === "INVALID_DATE") {
      return fail(error.code, "Choose a planning date within 31 days of today.", 400);
    }
    return fail("PLAN_UNAVAILABLE", "A validated plan could not be generated. Try again.", 503);
  }
}
