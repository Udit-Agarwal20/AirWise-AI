# AirWise AI Phase 4 report

## Summary

The dashboard and Plan now use city-specific air-quality context from Open-Meteo’s CAMS Global model. The dashboard displays US AQI, six pollutant concentrations, current validity, provider and model attribution, and PM2.5 and PM10 outlooks. The saved city remains the default. Guest previews and temporary city overrides work without an account. Saved routines continue to display independently of the environmental context.

## Repository inspection and baseline

Reviewed the three original AirWise AI specifications (PRD, Application Flow, System Architecture), `AGENTS.md`, `README.md`, dependency manifest and lockfile, environment template, and the prior reports and implementation, testing, and profile architecture documents. Inspected all public and workspace routes, dashboard and Plan components, layouts and navigation, global tokens, city catalogue and timezone support, client profile state, settings, authentication, storage adapters, Supabase migrations and tests, Vitest and Playwright configuration, and App Router route and fetch reference under the installed Next.js documentation.

Project-scoped `git status --short -- .` returned `?? ./` before and after. The parent Git workspace had no commits. The original three specifications were verified byte-for-byte by SHA-256. No Git write operations were performed.

| Baseline check | Result |
| --- | --- |
| Lint, typecheck, and production build | Passed |
| Vitest | 49 passed |
| Guest Playwright | 10 passed |
| Disposable Supabase cloud Playwright | 1 passed |
| Disposable migration status, database lint, and pgTAP | No pending migrations, no schema errors, 1 pgTAP file passed |

## Provider selection and scientific contract

Open-Meteo provided keyless responses covering all six pollutants and US AQI for four supported Indian cities. The request pins `cams_global`, UTC epoch timestamps, and a five-day UTC request period. The model’s coarse coverage, hourly output, retrieval time, and unknown model issuance are described in [Data providers](DATA_PROVIDERS.md). Measured sources were evaluated through official OpenAQ and CPCB/Data.gov.in material. A reliable measured-provider credential and verified station coverage were unavailable, so the shipped implementation uses CAMS modeled data. The contract can represent station provenance separately.

Current values retain provider units of `μg/m³` and treat missing values as unavailable, including pollutant-level gaps. Legitimate zero readings render as zero. US AQI derives its category from the US boundaries and preserves the provider’s AQI value. Indian CPCB AQI remains a distinct supported contract identity. No India AQI calculation is performed. See [AQI standards](AQI_STANDARDS.md) and the [Environmental data contract](ENVIRONMENTAL_DATA_CONTRACT.md).

## Data flow and reliability

- `GET /api/air-quality?cityId=delhi` resolves exactly one catalogue ID. A server-only adapter calls a fixed Open-Meteo origin with bounded timeout, response size, and retry behavior. Runtime validation rejects malformed data, unexpected units, duplicate timestamps, broken array alignment, invalid numbers and location mismatches.
- Typed failures distinguish invalid input, timeouts, upstream rate limits, service failures, and invalid or unusable payloads. The browser consumes the normalized contract, aborts superseded requests, and only renders the selected city’s response.
- The bounded process cache has a 30-minute default TTL, per-city request coalescing, and retry backoff. Independent clock rules assess scientific freshness, label stale fallback, remove past forecast points, and impose a 12-hour display limit. Modeled data with undisclosed issuance cannot be used for safety-critical timing. See [Architecture](AIR_QUALITY_ARCHITECTURE.md) and [Cache and freshness](CACHE_AND_FRESHNESS.md).
- The interface uses the city’s IANA timezone. It displays provider, source type, valid time, retrieval time, and issuance availability. The forecast includes a 24-hour and extended view, responsive SVG graphics and a semantic table, and separates missing values into gaps. The Plan shows city and environmental availability while retaining the saved routine.

## Files delivered

| Area | Files |
| --- | --- |
| API and environmental domain | `app/api/air-quality/route.ts`, `lib/air-quality/{contract,standards,errors,freshness,cache}.ts`, `lib/air-quality/providers/open-meteo.ts` |
| UI and client state | `hooks/use-air-quality.ts`, `components/dashboard/{air-location,air-overview,air-quality-dashboard,forecast-chart}.tsx`, `components/app-shell.tsx`, `app/(app)/layout.tsx`, dashboard and Plan pages, `app/globals.css`, `app/air-quality.css` |
| Tests | `tests/unit/air-quality-{domain,provider}.test.ts`, `tests/components/air-quality.test.tsx`, `tests/fixtures/air-quality/provider.ts`, `tests/e2e/phase4.spec.ts`, scoped environmental fixtures in existing Phase 2 and Phase 3 end-to-end tests |
| Configuration and docs | `.env.example`, `.gitignore`, `README.md`, five environmental reference documents, this report, `IMPLEMENTATION_PLAN.md`, `IMPLEMENTATION_STATUS.md`, `TESTING.md`, and the screenshot index |

No dependencies were installed or changed. The implementation uses native fetch, Next 16.4.6, React 19.3.1 and the existing Zod 4.6.7, Vitest 4.1.12, Playwright 1.65.1 and axe-core 4.14.1. Recharts was evaluated and the existing React stack was sufficient for this chart and accessible data table.

## Final verification

| Check | Actual result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm run test` | 91 tests passed in 8 files, including domain, provider, cache and component coverage |
| `npm run test:e2e` | 12 Chromium guest tests passed, including Phase 4 loading, stale, rate-limited and unavailable data, city switching, forecast controls, all nine existing routes, and guest navigation |
| `npm run test:e2e:cloud` | 1 passed against disposable local Supabase and Mailpit. Authentication and persistence were real, with a controlled environmental response. |
| Local migration status, database lint and pgTAP | No pending migrations, no schema errors, 1 pgTAP file passed |
| `npm run build` | Passed in guest configuration. The environmental endpoint was built as a dynamic route. |
| Responsive | Checked 320, 390, 768, 1024 and 1440 px in the browser suite without horizontal overflow. |
| Accessibility | Zero automated axe violations in checked fixture and live dashboard views on desktop and mobile. Browser checks exercised city selection via keyboard and chart controls. Automated coverage is limited to the checked rules and states. |
| Production browser | Live Delhi and Bengaluru dashboards, mobile views and Plan verified with no reported page errors. All 12 screenshots were visually inspected. |

## Live smoke and screenshots

On 29 November 2026 IST, direct Open-Meteo requests for Delhi, Mumbai, Bengaluru, and Kolkata each returned HTTP 200, the seven requested fields, and 120 hourly entries. Production browser requests through `/api/air-quality` returned HTTP 200 with current modeled values and 100 future points for both Delhi (US AQI 258) and Bengaluru (US AQI 63). Both snapshots were valid at 00:30 IST and fetched at about 01:17 IST. These are historical smoke-test examples. [Direct smoke details](DATA_PROVIDERS.md) · [Screenshot index](../artifacts/phase-4/README.md)

## Privacy, attribution, and limits

The server sends only city-catalogue coordinates and the environmental query configuration. The adapter receives no profile, routine, commute, account or precise location data. The fixed host and allowlisted city IDs prevent arbitrary client-directed fetches. The environmental endpoint requires no secret and shares no cache with private data. Browser preview selections live in workspace memory.

The dashboard attributes Open-Meteo and CAMS/ECMWF. Data attribution and the hosted service’s terms both apply. The hosted free access is subject to eligible non-commercial usage, rate limits, and availability. See [Access and attribution](DATA_PROVIDERS.md#access-and-attribution).

CAMS provides regional surface estimates at roughly 45 km resolution, with model issuance time undisclosed. The current cache is process-local and may disappear on restart. Browser refresh respects cache and backoff. No monitored-station feed is installed. These limits are disclosed in the interface or provider documentation. The original documents remain intact. This phase uses US AQI explicitly and retains the India index/provider integration for subsequent verified data work. No new deployment, recommendation or calculation feature was introduced.

## Completion and Phase 5 handoff

Phase 4 is complete. The next planning phase can consume the validated context and test provider/data rejection rules first, with fixtures for stale, unknown, partial, unavailable, and mismatched-city states. Timing logic should honor immutable commitments and the contract’s safety-timing flag. Future measured observations should retain their independent provenance.
