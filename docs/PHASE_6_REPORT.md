# AirWise AI Phase 6 report

## Executive summary

Indoor now uses saved household preferences and an optional assessment to prioritize identified sources, cookware and exhaust practices, ventilation limits, filtration, maintenance and budget-appropriate options. An explicit danger report replaces ordinary indoor guidance with emergency instructions. Sustainable Choices compares supported travel and household options while showing feasibility, cost, convenience, emissions and personal exposure separately. The selected comparison can supply inputs to Impact. The dashboard and the existing planner link to the new workflows.

## Phase 5 baseline and inspection

Phase 5 lint, typecheck, all 115 Vitest tests, all 14 guest browser tests and the production build passed before implementation. The baseline authenticated journey passed against the existing isolated local Supabase and Mailpit stack. Migration status, schema lint and the role-aware pgTAP file also passed.

Read the three original specifications, AGENTS, README, package manifest and lockfile, bundled App Router component and Link documentation, Phase 4 and 5 reports, and the implementation, profile, security, database, domain, air-quality, planner, guidance and testing documents required in the brief. Inspected the route layouts and shared components, City and Profile domains, account and guest repositories, provider and validated environmental/provenance pipeline, planner and final validator, and tests. The application uses the nine existing routes. The Git root is the user’s home directory and the project-scoped status is `?? ./`. Work was limited to this project and the disposable verification processes.

## Evidence and scientific boundary

Reviewed WHO household and personal exposure guidance, the US EPA indoor-air, filter and road-vehicle material, the National Academies’ mitigation review, and Indian CPCB, CAQM, waste, LPG and emergency references. The catalogue records scope and review date. US and European sources inform technical content rather than local regulation. Current Indian monitoring and advisories remain external links. There are no inferred regulatory stages or clinical conclusions. [Evidence catalogue](EVIDENCE_CATALOGUE.md) · [Indoor safety](INDOOR_SAFETY.md) · [Tradeoffs](ENVIRONMENTAL_TRADEOFFS.md)

## Architecture, rules and validators

- **Assessment and ranking.** A strict optional Zod contract distinguishes yes, no, unknown, not applicable and prefer not to answer. Fixed, versioned catalogue IDs rank source control before ventilation, filtration, maintenance and equipment. The post-generation validator checks eligibility, known IDs, uniqueness, declared applicability and the mutually exclusive urgent branch.
- **Cooking, ventilation and filtration.** Gas, electric and solid/mixed cooking get different support. Outdoor-vented exhaust must be reported. Window timing and indoor AQI have no fields. Mechanical particle guidance is supplemental and room suitability remains unknown. The catalogue distinguishes particles and gases and excludes intentional ozone generation. Maintenance refers to the manufacturer rather than invented intervals.
- **Budget.** Free-only and unspecified budgets exclude unverified purchase options. Low-cost dampness advice requires a compatible budget. Equipment options require affirmative feasibility and moderate or flexible budget. Urgent guidance ignores budget.
- **Comparisons.** Mode availability, fixed commitments, saved constraints, explicit no/unknown distinctions, budget and freshness feed a deterministic comparison policy. Active travel requires self-reported practicality and current non-elevated supported data, and remains conditional on local checks. The independent result validator rejects injected text, numbers, unsupported or duplicate options.
- **Integration.** Indoor and Sustainable Choices share workspace state. The dashboard projects relevant actions and progress. Plan adds read-only activity links. The Impact handoff carries revision-bound baseline, mode, distance, frequency, optional occupancy and provenance without calculation. No planner rules, schedules or accepted states are rewritten.

[Indoor architecture](INDOOR_INTELLIGENCE.md) · [Indoor catalogue](INDOOR_GUIDANCE_CATALOGUE.md) · [Alternatives architecture](SUSTAINABLE_ALTERNATIVES.md) · [Comparison contract](ALTERNATIVES_DATA_CONTRACT.md)

## File inventory and dependencies

| Area | Created or modified |
| --- | --- |
| Domain and evidence | `lib/indoor/{engine,repository}.ts`, `lib/alternatives/engine.ts`, `data/guidance/{phase6-sources,indoor-guidance,sustainable-guidance}.ts` |
| Interactive workspaces | `components/intelligence/{provider,indoor,alternatives,evidence,workspace-summary}.tsx`, `app/intelligence.css`, global CSS |
| Integration | Workspace layout, Indoor, Alternatives, Impact and Dashboard pages, Plan timeline activity links and profile presentation/cleanup |
| Tests | Indoor and alternatives unit and component tests, Phase 6 Playwright onboarding journey, and authenticated account state isolation in the existing cloud test |
| Docs and screenshots | Six Phase 6 references, this report, evidence catalogue, implementation plan and status, testing, README, screenshot directory and Git ignore |

No dependencies, migrations, profile schema changes or server routes were added.

## Personas and safety coverage

| Persona | Verified behavior |
| --- | --- |
| Free-only city student | Reported source reduction, moisture reporting and no equipment purchase |
| Caregiver | Gas and confirmed exhaust guidance with source priority, conditional cost and no changed obligation |
| Household with purifier | Unknown type stays uncertain. Confirmed mechanical type and maintenance status produce distinct guidance. |
| Outdoor worker | Fixed work and restricted commute prevent substitutions |
| Remote worker | No added commute. Optional errands can be compared. |
| Missing outdoor data | Indoor action guidance remains available. Current outdoor AQI and active-travel comparisons are unavailable. |
| Explicit emergency report | Gas, CO, fire and combustion choices suppress ordinary household actions. |

Scientific regression tests reject unsupported timing, indoor AQI, fake evidence, fabricated filter percentages and savings, ozone actions, unknown equipment, and duplicates. The engines use normalized current evidence and never order indoor or travel options by forecast-hour values. The previous fixed-activity and scientific tests remain active.

## Final verification

| Check | Result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Passed |
| `npm run test` | 143 tests passed across 13 files. All 115 baseline tests remain. |
| `npm run test:e2e` | 15 guest browser tests passed, including the Phase 5 planner and Phase 6 onboarding, assessment, checklist, comparison and handoff journey. |
| `npm run test:e2e:cloud` | One production Chromium journey passed with actual local authentication, Mailpit and profile persistence. Verified that account checklist state does not enter guest storage or carry over to another account. |
| Local Supabase migration, database lint and pgTAP | No pending migrations. No schema errors. One role-aware pgTAP file passed. |
| `npm run build` and production preview | Passed with Supabase unset. Built all nine original routes and retained the existing API routes. |
| Responsive and accessibility | Indoor and Alternatives passed overflow checks at 320, 390, 768, 1024 and 1440 px. Axe reported zero violations in checked desktop/mobile workspaces and the urgent state. Automated checks are limited to the scanned rules and states. |

Visually inspected the 14 requested fixture captures. The [screenshot index](../artifacts/phase-6/README.md) labels them and links to each screenshot. The live smoke is separate.

## Live-provider verification

On 29 November 2026 IST, the production app fetched real CAMS data through the existing Open-Meteo route for both cities without interception. Delhi returned HTTP 200 with modeled US AQI 244 and Bengaluru returned HTTP 200 with modeled US AQI 71, both valid at 07:30 IST. The data remained marked unsuitable for safety-critical timing. These values document the smoke only.

Both cities displayed outdoor readings separately from unmeasured indoor air and used reported outdoor-vented exhaust in the household assessment. Delhi’s Alternatives screen explicitly disclosed that its elevated regional context withheld active commute options. The transit comparison completed the Impact handoff on mobile with no page errors and no calculated results.

## Privacy and scope

Assessment responses, optional trip choices and the comparison handoff stay in browser memory. The guest checklist uses a versioned separate local record of approved IDs and explicit states. It is removed with a guest profile reset. Account or guest-preview checklists are tab-scoped. Sign-out or switching accounts clears the corresponding workspace state. Assessment inputs and action history are never sent to the air-quality provider. There are no new cloud writes or external integrations.

Limits include unchanged regional outdoor resolution, no indoor measurements, no near-route verification or current advisory ingestion, no guest storage transaction across tabs, and no cross-device checklist sync. Only transport substitutions are eligible for the handoff. The app leaves constrained or unsupported choices conditional or unavailable. The original specifications and Phase 5 safety contract remain authoritative.

## Completion and Phase 7 handoff

Phase 6 is complete. Verified that all three specification SHA-256 checksums match their baseline values. No changes were staged, committed or pushed. No deployment or Phase 7 calculation work was started.

Version and review verified factor data first. Respect profile revisions, missing data and conditional eligibility. Keep emission estimates and outdoor exposure proxies separate, show assumptions with provenance, and require actual comparable inputs before producing any number.
