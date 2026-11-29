import { createAirQualityService } from "./cache";
import { createOpenMeteo } from "./providers/open-meteo";

const requestedTtl = Number(process.env.AIR_QUALITY_CACHE_TTL_SECONDS);
const ttlMs = Number.isInteger(requestedTtl) && requestedTtl >= 60 && requestedTtl <= 3600 ? requestedTtl * 1000 : undefined;
const service = createAirQualityService({ provider: createOpenMeteo(), ttlMs });
export const getAirQuality = service.get;
