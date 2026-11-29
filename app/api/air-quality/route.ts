import { findCity } from "@/data/cities";
import { getAirQuality } from "@/lib/air-quality/service";
import { AirQualityError, airErrors } from "@/lib/air-quality/errors";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request) {
  try {
    const search = new URL(request.url).searchParams;
    const ids = search.getAll("cityId");
    const city = ids.length === 1 && search.size === 1 ? findCity(ids[0]) : undefined;
    if (!city) throw new AirQualityError("INVALID_CITY");
    return Response.json(await getAirQuality(city), { headers });
  } catch (error) {
    const failure = error instanceof AirQualityError ? error : new AirQualityError("PROVIDER_UNAVAILABLE");
    const { status, message } = airErrors[failure.code];
    const retryAfterSeconds = failure.retryAfterSeconds;
    return Response.json({ error: { code: failure.code, message, retryAfterSeconds } }, {
      status, headers: { ...headers, ...(retryAfterSeconds && { "Retry-After": String(retryAfterSeconds) }) },
    });
  }
}
