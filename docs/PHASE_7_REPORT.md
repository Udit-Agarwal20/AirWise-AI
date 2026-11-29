# AirWise AI Phase 7 report

## Executive summary

Impact now compares explicitly specified transport scenarios using a verified historical India factor catalogue. It shows per-traveller allocated baseline and replacement emissions, a signed change with percentage when defined, and the chosen period. The separate outdoor PM2.5 concentration-time tool works with a validated regional reference or a hypothetical concentration. Neither result represents an achieved saving, a personal dose or a safe activity time.

## Phase 6 baseline and files inspected

Before the change, lint, typecheck, 143 Vitest tests, 15 guest Chromium tests and the production build passed. The authenticated local Supabase and Mailpit journey passed. Migration status, schema lint and the role-aware pgTAP file passed against the disposable loopback instance.

Reviewed the original AirWise PRD, Application Flow and System Architecture, AGENTS, README, package manifest and lockfile, the bundled Next.js Server and Client Component and Route Handler references, and the required implementation, domain, database, security, environmental, planner, indoor, Alternatives, evidence and testing documents. Inspected the profile domain and storage adapters, routine and environmental boundary, existing planner and validation, quantitative handoff entry point, UI providers and routes, chart/CSS patterns and regression suites. Git resolves to the parent home directory. Project-scoped status was and remains `?? ./`. No Git write operations were performed.

## Research, factor policy and scientific interpretation

The four exact historical references come from the India GHG Program's 2015 road paper and retain its original CO₂ basis and distance denominator. The verified rows cover a petrol hatchback below 1,000 cc, a diesel sedan below 2,000 cc, a petrol scooter below 110 cc, and the historical intracity diesel bus average. Road-use adjustments and the source’s known geographic and service restrictions are visible. The original paper retains its copyright and is linked without packaging the PDF or tables.

Research also examined the India rail methodology page, WRI India, the GHG Protocol Scope 3 standard, the UK DESNZ 2026 release and methodology, WHO’s personal intervention guidance, National Academies material and US EPA exposure definitions. UK values were excluded from the Indian simulator. No compatible modern India value was established for electric, rail, other unlisted vehicle or mixed journeys. The production result is CO₂ and does not relabel the source as CO₂e. The engine tests the distinct CO₂e and gram conversion paths with non-production fixtures. [Factor provenance and exclusions](EMISSION_FACTOR_CATALOGUE.md) · [Outdoor proxy references](EXPOSURE_PROXY_METHODOLOGY.md)

The user selects an explicit class and fuel by choosing its factor. Vehicle-km records require occupancy including the driver. Passenger-km factors are already allocated. A mixed gas, boundary or geography does not produce a comparison. Return journeys use two equal-distance legs for each route. Baseline and alternative route distances can differ. The engine uses explicit replacement share, commute frequency and annual active weeks. Values remain in full precision until display. A separate validator checks inputs, revisions, source identity, metadata, projection and the weighted results. The factor ID is never a user-supplied factor value.

The outdoor proxy compares entered minutes with one shared PM2.5 concentration. Its unit is μg·h/m³. The authoritative regional branch checks current validity, PM2.5 presence, matching city, unit and explicit provenance. It rejects stale context and does not compare forecast hours. The manual branch remains available during an outage. Indoor and vehicle concentrations, personal inhalation, clinical outcomes and citywide AQI changes are outside both engines.

[Quantitative methods](EMISSIONS_METHODOLOGY.md) · [Architecture](IMPACT_ARCHITECTURE.md) · [Contracts](IMPACT_DATA_CONTRACT.md) · [Safety](IMPACT_SAFETY.md)

## Worked scenarios and persona coverage

| Scenario | Verified result or behavior |
| --- | --- |
| Private car to bus | 10 km one-way hatchback, one person, five return commutes gives 12.7 kg CO₂/person/week. A 12 km diesel bus alternative gives 1.81932 kg. |
| Partial replacement | At 25%, the same road comparison produces 9.97983 kg with a potential difference of 2.72017 kg. |
| Carpool | 12 km one-way hatchback with three people allocates 5.08 kg per traveller per week. It does not count vehicles removed. |
| Remote worker | Zero direct commute activity for removed legs, with the rest of remote work outside the accounting boundary. |
| Budget-limited student | The prior feasibility and budget rules still restrict Alternatives. Manual edits are clearly what-if inputs. |
| Unsupported factor | Unlisted modes and unknown factors show an unavailable result. |
| Outdoor worker | A 60 μg/m³ hypothetical assumption yields 30 and 10 μg·h/m³ for 30 and 10 outdoor minutes. Work constraints remain unchanged. |
| Elevated modeled pollution | Exposure and emissions remain separate and the regional reference gives no timing or route recommendation. |
| Higher-emission alternative | A 12 km diesel sedan with one occupant yields 19.2 kg per traveller per week, a potential increase of 6.5 kg over baseline. |
| Explicit annual projection | At 48 weeks, full car-to-bus replacement yields 609.6 kg baseline and 87.32736 kg scenario allocation. |

## Integration, privacy and files changed

The Phase 6 handoff now carries eligibility status and remains revision-bound. Manual modes and quantities do not alter it. Profile or feasibility changes clear outdated state. The workspace draft, output and dashboard projection are tab-scoped. Sign-out, deletion or account switching discard the corresponding state, with no local or cloud persistence. The planner links from commute activities without changing schedule or action state.

The original specification lists a server API. The app includes a thin, process-limited same-origin endpoint for standalone scenarios. It rejects supplied profile ownership, weather payloads and factor values. Browser profile and scenario fields are not requested by any external service. The only external data access uses the existing public city-to-provider query. No dependency installations, migrations or paid resources were required.

| Area | Changed |
| --- | --- |
| Domain | `lib/impact/{factors,contract,emissions,exposure}.ts`, `data/emission-factors/catalogue.ts` |
| HTTP endpoint | `app/api/impact/route.ts` |
| Workspace and CSS | `components/impact/{provider,workspace,dashboard}.tsx`, `app/{impact,globals}.css`, Impact, Dashboard and workspace layout routes |
| Existing integration | Phase 6 handoff and workspace provider, Alternatives and legacy input summaries, and planner commute links |
| QA | Impact fixture, unit and component tests, Phase 7 browser workflow, and additional checks in the authenticated regression |
| Deliverables | Six Phase 7 technical references, report, evidence and status documents, README, screenshot index, and PNG ignore rule |

## Final verification

| Check | Actual result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Passed |
| `npm run test` | 168 tests passed across 15 files, preserving the 143 baseline tests. |
| `npm run test:e2e` | 17 guest tests passed. The new browser journey and standalone route checks reproduced hand calculations, missing inputs, revision invalidation, an outage and the hypothetical fallback. |
| Authenticated browser | The local Supabase and Mailpit journey passed and verified a signed-in Impact estimate and that the next account does not receive its inputs or dashboard result. |
| Database | Migration check found none pending. Schema lint and the role-aware pgTAP file passed. |
| Production build | Passed with Supabase unset and included the new dynamic `/api/impact` route. |
| Responsive and accessibility | No horizontal overflow at 320, 390, 768, 1024 and 1440 px. Axe reported zero violations in checked desktop and mobile Impact states. These scans cover selected rules and states. |

Visually inspected 15 requested fixture captures. See the [screenshot index](../artifacts/phase-7/README.md).

## Live Open-Meteo verification

The production browser and standalone Impact endpoint used uninjected CAMS PM2.5 on 29 November 2026 IST. Both cities returned HTTP 200. The reference was valid at 07:30 IST and the model issuance time was unavailable. These are time-specific smoke results. Input durations were hypothetical.

| City | Regional modeled PM2.5 | 30 minute outdoor component | 10 minute outdoor component |
| --- | ---: | ---: | ---: |
| Delhi | 182.5 μg/m³ | 91.25 μg·h/m³ | 30.416667 μg·h/m³ |
| Bengaluru | 22 μg/m³ | 11 μg·h/m³ | 3.666667 μg·h/m³ |

Both retained the provider’s safety timing restriction. The production pages displayed the provenance and separate proxy units, with no browser errors or mobile overflow.

## Completion, limits and Phase 8 handoff

Phase 7 is complete. The three source specification SHA-256 values match their baseline values. No changes were staged, committed or pushed.

The historical India references cover specific fuel and vehicle classes, with no general current Indian fleet average. Unsupported modes remain unavailable. The fixed-concentration proxy cannot characterize indoor, in-vehicle or route-level air. Relative percentages at zero baseline remain unavailable. The tab-only design does not synchronize on reload or across devices.

A future explanation layer can consume the separate approved output models, preserve missing states and scientific limits, and cite original factor metadata. It should not recalculate estimates, combine the metrics into a score, or introduce timing or health claims. No Phase 8 work started.
