# AirWise AI Phase 2 implementation report

## Summary

Phase 2 adds a six-step local guest profile flow, routine and preference editing, browser-local persistence and real profile context in the existing workspace. The application preserves its Phase 1 visual system and nine routes. Environmental readings, forecasts, estimates, recommendations and assistant responses remain unavailable. No Git commit, push or deployment was made.

## Baseline and files inspected

Before edits, `git status --short` reported the project under a parent home-directory Git root on an unborn `main` branch. Workspace inspection used a path-scoped status to avoid including sibling files. The project already contained the Phase 1 scaffold and npm lockfile. `npm run lint`, `npm run typecheck` and `npm run build` passed on the original code. The script inventory showed no existing test script.

Read the PRD, Application Flow, System Architecture, `AGENTS.md`, `README.md`, manifest, lockfile metadata, TypeScript, ESLint, PostCSS and shadcn configuration. Inspected all route pages and layouts, navigation, components, utilities and design tokens. Reviewed the prior Phase 1 report in the conversation and the attached Phase One research prompt. Consulted the installed Next.js guides for client/server boundaries, context, router navigation, Vitest and Playwright. The three project specs retained their original SHA-256 checksums.

## Architecture and implementation

- **Domain.** Zod schemas validate city IDs, named time zones, routine structure, travel distance and frequency, and other optional profile fields. A verified GeoNames extract supplied the 17 rounded city points. See [Domain models and provenance](DOMAIN_MODELS.md).
- **Onboarding.** The location, lifestyle, routine, transportation, household and review steps preserve the current draft. Review supports editing each section and explains browser storage before saving. An empty routine is valid. Routine examples are editable suggestions.
- **Persistence.** One root client provider uses a profile service and an asynchronous repository contract. The LocalStorage adapter starts after hydration, validates both directions, guards version and revision, and preserves unreadable data until explicitly deleted. A valid stored record indicates completion. See [Profile architecture](PROFILE_ARCHITECTURE.md).
- **Settings and workspace.** Shared profile fields and the routine editor support edit, save and cancel in Settings. A confirmation dialog protects deletion. The dashboard shows the saved city, profile status, lifestyle and fixed/flexible counts. Plan displays the user-entered routine, Indoor and Alternatives use saved preferences, and Impact shows an optional one-way baseline input. All remain functional in guest preview.
- **Accessibility.** Native radios, checkboxes, selects and time controls provide keyboard interactions. The UI uses labelled groups, step-heading focus, field errors, status announcements and a native confirmation dialog. The existing skip link and mobile tabs remain in place.

## Files created and updated

| Area | Files |
| --- | --- |
| Local data and domain | `data/cities.ts`; `lib/profile/{id,local-repository,model,presentation,repository,routine,service}.ts` |
| UI | `components/profile/{fields,onboarding,profile-fields,profile-provider,profile-status,profile-summary,routine-editor,settings,workspace-details}.tsx`; `components/profile/use-profile-draft.ts`; `app/profile.css` |
| Phase 1 integration | `app/layout.tsx`, `app/globals.css`, landing and onboarding pages, dashboard, plan, indoor, alternatives, impact and settings pages, `components/app-shell.tsx`, `components/brand.tsx`, `components/dashboard/air-overview.tsx` |
| Tests and package metadata | `package.json`, `package-lock.json`, `vitest.config.mts`, `playwright.config.ts`, `tests/profile-fixtures.ts`, `tests/unit/{profile.test.ts,storage.test.tsx}`, `tests/components/profile.test.tsx`, `tests/e2e/phase2.spec.ts` |
| Documentation and artifacts | `README.md`, the six Phase 2 docs, `artifacts/phase-2/README.md`, and `.gitignore` rules for generated PNGs and Playwright reports |

## Installed dependencies

Production dependency Zod **4.6.7** implements the specified runtime validation contract. Dev dependencies are Vitest **4.1.12**, React Testing Library **16.3.3**, Testing Library DOM **10.4.2**, user-event **14.6.13**, jsdom **26.1.0**, Playwright **1.65.1**, and axe-core **4.14.1**. The existing Next.js, React, TypeScript and styling stack stayed pinned. npm reported a deprecated jsdom transitive encoding package and blocked an optional macOS watcher install script. The test suite does not require that script.

## Validation

See [Testing](TESTING.md) for commands and the [screenshot index](../artifacts/phase-2/README.md) for the ten requested screens.

| Command or check | Result |
| --- | --- |
| `npm run lint` | Passed with no warnings or errors. |
| `npm run typecheck` | Passed route type generation and `tsc --noEmit`. |
| `npm run test` | 33 passed across three files, including 27 unit tests and 6 interaction tests. |
| `AIRWISE_CAPTURE_SCREENSHOTS=1 npm run test:e2e` | 9 passed against a production preview on port 3192. Covered onboarding, reload, route profile projections, settings edits, reset, corruption, stale drafts, keyboard operation, and five responsive widths. The main journey observed zero third-party HTTP requests and no browser errors. |
| Axe core | Zero automated violations across 11 audited desktop/mobile states using selected WCAG 2.2 A/AA rules. Manual screen-reader and non-Chromium testing remain outside this validation. |
| `npm run build` | Passed. Next.js prerendered all nine application routes. |
| Production visual review | Inspected all ten captures, including desktop onboarding, dashboard and settings plus mobile onboarding and dashboard. The PNGs live in the workspace and are Git-ignored. |

The initial browser runs caught a test-only TypeScript error and two ambiguous alert selectors. The final run passed after correcting the test code.

## Privacy, limitations and scope decisions

The app stores the city ID and ordinary preferences under one browser-local key. It has no profile network transport, tracking, exact address or location permission prompts. Explicit deletion removes the record. Routine names and constraints are user-written, with guidance to omit private details. Same-origin code and people using the same browser profile can read the saved data. There is no account isolation or browser-to-browser sync. Revision checks cover stale drafts but simultaneous writes can still race. Reloading an unfinished editor discards its in-memory draft, and browser history navigation can bypass the app’s link guard.

The original PRD release table assigned planning and impact to its second phase. This delivery follows the later research sequence and the explicitly authorized onboarding scope. The original flow includes consent-based location detection; Phase 2 provides manual selection only. It also expands the original four onboarding stages into the requested six screens. Optional sensitivity collection is deferred to respect the original privacy guidance. The existing Assistant route continues to explain its unavailable state. None of these decisions changes the source specs.

## Recommended Phase 3 plan

1. Specify the authenticated profile record and schema migrations against the existing profile and routine types.
2. Implement an authenticated repository with owner-scoped profile and activity access. Exercise anonymous and cross-account isolation, including parent/child ownership.
3. Add an explicit import choice for a browser-local profile and define what to keep when a cloud record already exists. Keep the guest path available.
4. Verify create, update, sign-out and account/profile deletion. Keep provider, recommendation and AI work outside that scope.
