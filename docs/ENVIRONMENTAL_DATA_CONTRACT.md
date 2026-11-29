# Environmental context v1

The public endpoint is `GET /api/air-quality?cityId=delhi`. It accepts the catalogue IDs for all 17 supported cities and rejects additional or duplicate query keys.

| Field | Meaning |
| --- | --- |
| `version` | Contract version, currently 1 |
| `location` | Catalogue city ID, name, IANA time zone, requested coarse coordinates, and optional returned grid coordinates |
| `source` | Provider ID/name, original source, documentation and attribution URLs, data kind, model and resolution or station identity |
| `fetchedAt`, `assessedAt`, `cacheExpiresAt` | UTC fetch, assessment and cache timestamps |
| `issuedAt` | Model issuance timestamp if explicitly supplied, otherwise null |
| `current` | Valid time, separate observation time for observations, reported interval, optional standard-specific AQI and pollutant readings |
| `forecast` | Hourly interval and strictly increasing future points. Each has a valid time, optional AQI and pollutant readings. |
| `quality` | Separate freshness, completeness, delivery mode, refresh error and conservative safety-timing eligibility |

A pollutant reading has a nullable concentration, explicit unit, optional averaging period, valid time and source ID. The normalized Open-Meteo values preserve `μg/m³` for PM2.5, PM10, NO₂, SO₂, CO and O₃. Open-Meteo documents these as near-surface values at the indicated hour. No numeric averaging duration is attached. Gases retain provider mass concentration, including CO. The service preserves legitimate zero and keeps missing values as null.

The adapter requests GMT and Unix epoch seconds, and converts timestamps to ISO 8601 UTC. Axis, validity and retrieval labels use the catalogue’s IANA time zone. Hourly arrays must align with the time axis, timestamps must be unique and hourly, and unsorted valid tuples are sorted together. Missing arrays and null entries retain their identity and gap. A single response has one source and data kind. Modeled data has no observation timestamp.

Structured error responses use `{ error: { code, message, retryAfterSeconds? } }`. Statuses distinguish invalid city (400), provider rate limiting (429), invalid provider response (502), unavailable data (503), and timeout (504). No original provider error body is returned.
