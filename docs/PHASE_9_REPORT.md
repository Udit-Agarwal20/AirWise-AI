# AirWise AI Phase 9 implementation report

## Executive summary

Phase 9 stabilizes the existing application for a guest-first release. The release candidate updates the outdoor fallback lifecycle, aligns the Assistant and Daily Brief with the viewed city, adds browser protections and provider deadlines, and streamlines the Assistant. The sample Delhi workspace uses the real recommendation and calculation engines while keeping its state separate from guest and account data.

## Baseline and workspace inspection

| Check | Before changes |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm run build` | Passed |
| `npm run test` | 245 tests, including 54 Assistant evaluation questions |
| `npm run test:e2e` | 20 Chromium tests |
| `npm run test:e2e:ai` | One production browser test using a mocked Gemini transport |
| `npm run test:e2e:cloud` | One production browser journey against disposable loopback Supabase |
| Database migration-up, lint and pgTAP | Two migrations already applied, zero lint findings, one passing pgTAP file |
| `npm audit --json` | Zero reported vulnerabilities |
| Open-Meteo API smoke | Delhi HTTP 200, approximately 799 ms end to end, live modeled US AQI, 115 upcoming points and unknown issue time |

Inspected the PRD, Application Flow, System Architecture, AGENTS.md, README, package and lockfile, environment template, provider and AQI references, architecture and methodology documents, testing and phase reports. Phase 2 through 8 reports are present in the workspace. Phase 1 is documented by its foundation and the Phase 2 baseline. Application inspection covered public and workspace route groups, shared providers and styles, API handlers, validation, repositories, algorithms and supporting data, the two migrations, auth templates and test configuration. Bundled Next.js Route Handlers, headers, viewport and production checklist documentation informed the changes.

The shell was scoped to AirWise AI. Git still identifies the home directory as its root and reports the project directory as untracked there. Checksum comparison confirmed identical original specifications before and after the changes.

## Findings and release decisions

[Findings by severity and independent calculations](AUDIT_REPORT.md) · [Reproduction, root causes and tests](BUG_FIX_LOG.md) · [Security, account, database and AI boundaries](SECURITY_REVIEW.md)

The sample workspace reuses the existing profile context with a separate in-memory scope. Its profile stays read-only. The real planner is loaded on demand and runs with the current normalized outdoor context, or general evidence during an outage. Indoor, transport, Impact and Assistant results stay in the demo scope. Automated checks preserve an existing Pune guest profile while exploring Delhi, then verify its restoration and confirm the demo made no planning, profile-write, impact or Assistant POST. The same browser demo contains no account or provider credentials.

The main Assistant has five direct suggestions, one question field and a secondary native disclosure for additional topics. Evidence remains available per answer. The answer receives focus and the local/external statuses are explicit. The same deterministic cards retain their limitations and urgent override. The dashboard prioritizes the air overview and interpretation before technical forecast detail.

## File inventory

| Area | Created or modified |
| --- | --- |
| Build and browser | New `next.config.mjs`. Updated `.gitignore`, `app/layout.tsx`, `app/globals.css` and `app/assistant.css`. |
| Routes | Updated landing, onboarding, dashboard and settings pages. |
| Profiles and demo | Added `data/demo-profile.ts` and `components/profile/demo-controls.tsx`. Updated profile provider, workspace details and onboarding copy. |
| Interactive workspaces | Updated app shell, Assistant workspace/provider, Dashboard air quality, planner provider/UI, household provider/UI and Impact outdoor-proxy UI. |
| Reliability | Updated `lib/account/server.ts`, `lib/air-quality/freshness.ts`, `hooks/use-air-quality.ts` and `lib/ai/context.ts`. |
| Test suites | Created `tests/e2e/phase9.spec.ts`. Updated Phase 2, Phase 3 guest/cloud and Phase 8 locators for the new UI. Scoped the Phase 6 and 7 reload assertions to the visible page, preserving their expected content and interactions. |
| Documentation | Updated README, implementation plan and status, and testing. Added audit, bug fix, security, performance and accessibility reviews, release checklist, deployment guide, demo script, limitations and this report. |

No dependency or database migration changes were required. The npm lockfile remains unchanged. Generated screenshots are local Git-ignored files.

## Final verification

| Check | Result |
| --- | --- |
| Lint and TypeScript | Both passed. |
| Unit and component suite | 245 passed in 17 files, including all 54 curated Assistant evaluation cases. Existing adversarial tests reject altered ID selections, untrusted claims and unauthorized inputs. |
| Production Chromium | 24 passed. The full demo, expired fallback, headers and preview isolation add to the 20 earlier regressions. |
| Mocked Gemini SDK | One production browser test passed. It exercises the SDK boundary and fallback. |
| Disposable Supabase | One authenticated browser journey passed. Migration check applied no pending changes, schema lint passed, and the pgTAP file passed. The native stack was stopped after verification. |
| Live Open-Meteo | Delhi HTTP 200. The UI showed the 45 km regional model disclosure, US AQI and unavailable model issuance. The response had 110 forecast points. The observed UI request took 843 ms and an immediate cache hit took 42 ms. |
| Live Gemini | Unverified. No authorized key and eligible private adult environment were available. The public Assistant stays rule-based. |
| Accessibility | Existing axe scans passed, with added conversation and mobile composer scans. Chromium checked 320, 390, 768, 1024 and 1440 px, keyboard interaction and the focused composer above the mobile navigation. WebKit passed a 390 px demo and Assistant smoke. Firefox could not launch a temporary profile on this host. |
| Production build | Next.js 16.4.6 built successfully. The final guest build requires no account or Gemini credentials. A scan of browser JS chunks found no Gemini credential identifiers, mock credential or Gemini endpoint. |

The production mobile sample loaded 71,212 fewer font bytes per route. The new UI adds about 3.7–4.8 kB of route JavaScript. See [measured timings and limitations](PERFORMANCE_REVIEW.md). No dependency updates were applied.

Sixteen captures are saved in `artifacts/phase-9/`. Files 01–02 cover Landing and Onboarding. Files 03–10 cover the fixture sample dashboard, Daily Plan, Indoor, Sustainable Choices, Impact, Assistant welcome, conversation and evidence. Files 11–13 cover mobile dashboard, Assistant and Impact. File 14 captures a controlled provider outage, file 15 captures the live Open-Meteo dashboard and file 16 shows the fixture Impact methodology disclosure. See [testing and capture instructions](TESTING.md).

## Handoff

**Verdict:** Ready for Phase 10 deployment preparation.

Local guest release preparation can proceed. Production deployment, isolated Git setup, event eligibility, service-terms fit and hosted preview validation remain Phase 10 gates. Account identity deletion policy and production Supabase configuration gate optional public account mode. Live Gemini has an independent authorization and eligibility gate and remains unverified. If the event requires actual external AI usage, confirm that requirement before presenting this as eligible.

[Release checklist](RELEASE_CHECKLIST.md) · [Exact Phase 10 sequence](DEPLOYMENT_GUIDE.md) · [Demo script](DEMO_SCRIPT.md) · [Known limitations](KNOWN_LIMITATIONS.md)
