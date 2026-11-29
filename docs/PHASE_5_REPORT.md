# AirWise AI Phase 5 implementation report

## Executive summary

Daily Plan now builds a dated timeline from the user’s saved weekly routine. Fixed commitments and the original times and durations are preserved. A deterministic engine offers optional adaptations with feasibility conditions, qualitative benefits, limitations, and references. The dashboard shows today’s plan, upcoming activities, suggestions and completed actions. A missing or unsuitable environmental snapshot leads to general guidance.

## Baseline and repository review

Before implementing, ran lint, typecheck, Vitest, guest Playwright and the production build. All passed, including 91 Vitest tests, 12 guest browser tests, and the existing nine routes. The previous Phase 4 report recorded one passing authenticated browser journey. The authenticated suite was rerun with new owner-isolation checks in the final Phase 5 pass. The disposable stack was resumed for this phase’s database and final authenticated checks.

Reviewed the PRD, Application Flow, System Architecture, `AGENTS.md`, README, npm manifest and lockfile, Next 16 bundled route-handler and client-component references, implementation plan and status, profile and domain notes, database and security docs, Phase 2 through 4 reports, environmental architecture, contract, provider, AQI and cache docs, and test guidance. Inspected the profile domain, weekly schedule and storage repositories, account boundary, provider state, city catalogue, forecast and cache code, design tokens, dashboard, Plan, and test suites. Direct dependencies matched the lockfile. The three specifications have matching before and after SHA-256 hashes. The Git root is the home directory, with project-scoped status `?? ./`. No Git write operations were performed.

## Architecture, evidence, and safety

The private planning route accepts a strict 64 KiB request and resolves environmental data through the existing Phase 4 service. Guests submit a reduced profile projection. The authenticated path verifies the user and retrieves the current owner-scoped profile revision. The route allows only catalogue cities and uses the same service as the public air-quality endpoint. A bounded process request limit and the existing environmental cache reduce extra traffic. Response caches are private and no-store.

The pure engine expands weekly slots in the selected profile timezone, including overnight carryover. A central eligibility check distinguishes evidence availability, freshness, completeness, provenance, scale, and timing suitability. Rules check hard constraints before stable product ordering. An independent final validator checks the original timeline, approved identities, reference data, eligibility and absence of unapproved fields. Conditional transport and errand options are ordinary feasibility suggestions. WHO guidance informed exposure and smoke suggestions. CPCB and CAQM establish the Indian monitoring and advisory context. AirNow and US EPA material supports US AQI interpretation and the idling rule. [Evidence catalogue](EVIDENCE_CATALOGUE.md) · [Planning data contract](PLANNING_DATA_CONTRACT.md) · [Safety review](PLANNER_SAFETY.md)

CAMS regional estimates cannot determine suitable activity hours. Missing model issuance and the provider’s timing restriction are preserved. No route is calculated, no indoor AQI is inferred, and no exposure, emissions or health outcome is quantified. Free-only budgets exclude options with uncertain fares. The planner treats free-text restrictions as a reason to suppress changes until a person can assess them.

## State and privacy

Suggested, accepted, skipped and completed actions are explicit user states. Completion is idempotent and never follows solely from elapsed time. Compatible states survive regeneration. Changes in profile revision, city, date, policy or relevant environmental class mark a plan for review. A limited history retains prior tracked actions. Guest data is transiently processed by the same-origin server and guest history is saved only in the browser. The application sends no profile or activity text to Open-Meteo. Plan history can be removed directly or with a guest profile deletion.

Account plan state is isolated in the current tab session and cleared on reload, profile deletion, sign-out or account change. The account profile stays in Supabase via the existing owner-scoped RPC. The Phase 5 request explicitly allows this persistence scope. Cloud plan tables and migration changes were deferred. [Plan persistence](PLAN_PERSISTENCE.md)

## Persona verification

| Scenario | Decision observed in automated tests |
| --- | --- |
| Delhi student | Preserved college. With current elevated evidence, offered conditional indoor exercise. With a moderate estimate, used the general lower-exertion option. |
| Working professional | Preserved work, checked an available private-car alternative and offered consolidation. When availability was withdrawn or budget was free-only, the applicable car rule was optional idle reduction. |
| Outdoor worker | Preserved the shift and offered employer-approved break guidance. |
| Caregiver | Preserved school, offered optional errands consolidation and avoiding optional smoke. The profile had no purifier. |
| Remote worker | Kept indoor work as entered and suggested an applicable adaptation only for flexible outdoor exercise. |
| Missing environmental data | Kept the timeline, used general suggestions and omitted current AQI. |

A further 32 deterministic routine variations exercised immutability, ID uniqueness, phase calculation, duration preservation, free-text restrictions and fixed commitments. Mutation tests rejected unsupported recommendation times, changed fixed activities, unknown rule IDs and duplicate or incompatible actions.

## Files changed

| Area | Files |
| --- | --- |
| Engine | `lib/planner/{activities,contract,engine,environment,repository,rules}.ts`, `data/guidance/planner-guidance.ts` |
| Server | `app/api/plan/route.ts`, `lib/air-quality/service.ts`, `app/api/air-quality/route.ts` |
| UI | `components/planner/{daily-planner,plan-provider}.tsx`, `app/(app)/{layout,dashboard/page,plan/page}.tsx`, `components/dashboard/{air-location,air-quality-dashboard}.tsx`, `components/profile/{profile-status,workspace-details}.tsx`, `app/{globals,planner}.css` |
| Storage | `lib/profile/local-repository.ts` |
| Validation | `tests/unit/{planner,plan-route}.test.ts`, `tests/components/planner.test.tsx`, `tests/fixtures/planner/scenarios.ts`, `tests/e2e/phase5.spec.ts`, additional account-isolation coverage in `tests/e2e/phase3-cloud.spec.ts` |
| Documentation | This report, six planner reference docs, README, implementation plan and status, testing guide, and screenshot index |
| Artifacts | Twelve ignored PNGs under `artifacts/phase-5/`. Updated `.gitignore`. |

No dependencies were installed. The planner uses native Intl, Next’s existing request interfaces and Zod. The existing test and browser tools remained in place.

## Verification

- Lint, typecheck and 115 Vitest tests passed across 11 files.
- The production guest browser suite passed all 14 tests. The planner journey covered onboarding, keyboard generation, evidence, acceptance, skipping, completion, reload, city mismatch, stale and unavailable data, invalidation after editing, and regeneration.
- The authenticated Chromium journey passed against real local Supabase and Mailpit. It verified account-sourced planning inputs, no guest storage writes, tab-state isolation after sign-out and switching, and HTTP 401 for a wrong-owner plan assertion. The authorized browser plan response used a deterministic fixture.
- The standalone production build passed with the new dynamic planning endpoint.
- Database migration status, schema lint and one role-aware pgTAP test file passed on disposable loopback PostgreSQL. No migrations were pending or added.
- Five viewports were checked at 320, 390, 768, 1024 and 1440 px. Axe reported zero violations in the checked Plan and dashboard states. This does not establish complete WCAG conformance.
- The [screenshot index](../artifacts/phase-5/README.md) identifies all 12 desktop and mobile fixture captures.

## Live provider smoke

Production Chromium generated plans on 29 November 2026 IST using actual Open-Meteo responses and synthetic guest profiles. The public environmental route and private planning route returned HTTP 200 for both cities. The app displayed two unchanged activities in each plan. The AQI values below record this test only.

| City | Modeled US AQI at 06:30 IST | Planning mode | Exercise suggestion | Timing eligible | Generate through render |
| --- | ---: | --- | --- | --- | ---: |
| Delhi | 246 | Limited context | Consider a suitable indoor version | No | 124 ms |
| Bengaluru | 70 | Limited context | Keep a lower-exertion option in mind | No | 96 ms |

Both modeled summaries had unknown issue time. No recommendation contained an alternative hour. The timed step followed the public environmental request so it reflects a warm-cache browser generation, not provider request latency. Desktop and 390 px mobile displayed the timeline without page errors. The fixture screenshot set is separate.

## Completion and Phase 6 handoff

Phase 5 is complete.

The original specs’ broad release table groups work differently from the explicitly requested Phases 1–5. Phase 5 retains the safer Phase 4 data interpretation and the existing non-sensitive profile, without adding the optional sensitivity flag. Account tracking is tab-scoped. Guest storage is bounded to seven plan versions and lacks a cross-tab transaction primitive. Civil-time handling preserves wall-clock schedules and does not pick an exact instant for DST gaps or repeated times. The planner deliberately offers fewer suggestions if the user’s constraints or evidence do not support more.

Phase 6 can extend separately reviewed indoor source control, then add ventilation and filtration logic only if its own conditions and limitations are explicit. Preserve the distinction between outdoor modeled conditions and indoor measurements. Impact calculations and AI explanations remain separate future work.
