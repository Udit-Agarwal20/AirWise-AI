# AirWise AI Phase 3 implementation report

## Summary

Phase 3 extends the nine existing routes with email/password accounts, authenticated profile storage, explicit browser-profile import, and PostgreSQL revision checks. Guest mode remains usable with empty public Supabase configuration. The existing provider and validated profile model serve both modes.

## Baseline and Git isolation

Before implementation, lint, TypeScript, 33 Vitest tests, nine Playwright tests and the Phase 2 production build passed. The working directory was AirWise AI. Git resolved to the parent home directory on an unborn main branch; project-scoped status reported `?? ./`. The parent repository, remotes and configuration were left alone. There were no commits or pushes. The README documents how to create a project-specific repository after approval.

## Materials inspected

Read the pasted Phase 3 requirements, PRD, Application Flow and System Architecture, repository agent guidance, README, Phase 2 report, implementation plan/status, domain/profile architecture and test documentation. Inspected the npm lockfile and version ranges, Next.js Route Handler, cookie and server/client docs, the profile service and repository, Zod types, city data, shared provider, Settings, onboarding, dashboards, layouts, styles and existing Vitest and Playwright suites. Verified the three source-spec checksums before and after. Reviewed official [Supabase changelog](https://supabase.com/changelog), [SSR Auth](https://supabase.com/docs/guides/auth/server-side), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [RLS testing](https://supabase.com/docs/guides/database/postgres/testing-row-level-security), and [local CLI](https://supabase.com/docs/guides/local-development) documentation.

## Architecture and files

- [Database](DATABASE.md) covers the ER diagram, migration sequence, 17 reference cities, ownership matrix, routine constraints, cascade semantics and transaction-scoped revision check.
- [Authentication](AUTHENTICATION.md) covers email flows, cookies, protected requests, public environment variables and the local setup.
- [Cloud persistence](CLOUD_PERSISTENCE.md) covers the shared repository, validated RPC mapping, retry behavior, conflict recovery and account switching.
- [Data migration](DATA_MIGRATION.md) covers explicit consent, cloud replacement, verified readback and optional browser deletion.
- [Security](SECURITY.md) covers the privacy and authorization boundary.

Created `supabase/config.jsonc`, two ordered SQL migrations, a pgTAP test, and local email templates. Added `lib/account/`, the cloud repository, cloud Zod contracts, and guest-import comparison. Added account components, App Router auth pages, and `app/api/account/` and `app/api/profile/` handlers. Updated the existing profile provider, profile status, Settings, onboarding, dashboard, landing page, shell and CSS. Added `.env.example`, Vitest/component tests, guest and cloud Playwright specs plus the authenticated test config. Updated README, the implementation plan/status and testing documentation, retaining the Phase 2 report.

Added `@supabase/ssr` **0.12.7** and `@supabase/supabase-js` **2.119.2** to the existing npm lockfile. The SDK requires Node 22+, so the app declares Node 22.13+ or 24+. The tested host ran Node 24.15.0 and npm 12.0.2. Existing Next.js, React, TypeScript and test framework versions were preserved. The CLI **3.4.0** and supplemental PostgreSQL WASM tool **PGlite 0.6.1** were installed in a temporary directory, outside runtime dependencies.

## Verification

| Check | Actual result |
| --- | --- |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed route type generation and non-emitting TypeScript verification. |
| `npm run test` | 49 unit and component tests passed across five files. All 33 Phase 2 tests remain. |
| `npm run test:e2e` | 10 Chromium tests passed on the production guest build, including all nine Phase 2 tests. All original routes rendered without horizontal overflow across the five baseline widths. |
| `npm run test:e2e:cloud` | One comprehensive production Chromium journey passed against real local Supabase Auth and PostgREST. It covered email verification, consent and readback, profile/routine persistence, reload, stale edits in two browser contexts, cross-account denial at the app and Data API, cloud deletion, sign-out and sign-in with a recovered password. |
| Local Supabase migration | The CLI applied both migrations to a fresh native PostgreSQL 17.12 stack. A subsequent `supabase migration up` reported no pending changes. |
| `supabase db lint --schema airwise,public --fail-on warning` | Passed with no schema errors on the real PostgreSQL stack. |
| `supabase test db` | Passed the pgTAP suite. One TAP assertion covers the role-aware SQL checks for two users and the anonymous role, including atomic rollback, replay, CAS and cascade. The same SQL assertions also passed in a disposable PGlite engine with a minimal Auth fixture shim. |
| `npm run build` | Passed. The original nine pages are still prerendered. Auth and profile APIs run on demand. |
| Accessibility and visual check | Axe reported zero automated violations in the audited guest/account states. Chromium desktop and mobile renders were visually inspected and 11 captures were saved. Manual screen-reader tests and cross-browser certification are outside this check. |

The standard Docker-only CLI start was unavailable on this host. Full integration verification used the pinned CLI’s native runtime in a temporary project. Database commands targeted its explicit loopback DSN; no remote database was linked. Early browser checks exposed a loopback hostname mismatch, an unbound browser fetch call and an auth form hydration race. All three were corrected and the complete browser sequence was rerun.

**Phase 3 completion status: complete.** [Desktop and mobile screenshot index](../artifacts/phase-3/README.md) · [Reproduction commands](TESTING.md)

## Decisions and remaining limits

- Optional account persistence is in scope. The original release table coupled persistence with Gemini, while this delivery follows the later phase sequence and the explicit Phase 3 boundary.
- The city and routine data remain privacy-limited, with general preferences and user-supplied short activity text. Cloud transport occurs on explicit account actions. Authentication credentials and one-time hashes stay out of screenshots and app logging.
- Cloud profile deletion removes associated routines and preserves the identity account. Complete identity deletion is deferred. Unfinished draft recovery is also deferred, so unsaved drafts are lost on reload.
- Guest storage remains subject to the documented cross-tab LocalStorage race. Cloud writes use transactional revision checks.
- All testing used synthetic accounts and a disposable loopback environment. No hosted resource or deployment was created.

## Recommended Phase 4 plan

Define the normalized environmental data contract and verify provider access, licensing, freshness and source attribution. Add a server-side adapter and cache keyed by city and data kind. Keep measured observations, modeled forecasts and AQI standards labelled separately. Cover missing, stale and malformed data before using environmental context in planning. Phase 4 has not started.
