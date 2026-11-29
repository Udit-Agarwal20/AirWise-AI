# Phase 2 testing

Use Node.js 24 and npm.

```bash
npm ci
npx playwright install chromium
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

`npm run test:watch` watches the Vitest suite. The persistence tests run in Node with injected Storage mocks. Component tests use React Testing Library and user-event in jsdom. The suite covers required and optional data, city and time-zone validation, numerical limits, cross-midnight overlap detection, versioned persistence, corrupt data, SSR, storage failure, onboarding, editing and explicit reset.

The Playwright script builds the application and starts a production preview on loopback at port 3192. It uses Chromium and a separate browser context per test. The suite covers the full guest profile journey, keyboard and mobile navigation, cross-tab edits, corrupt-data recovery and all nine routes at five viewport widths. It verifies that the main journey makes no third-party HTTP requests and keeps environmental measurements unavailable.

Axe scans representative onboarding steps, the routine editor, Settings and desktop/mobile dashboard states against available WCAG 2.2 A/AA rules. These scans supplement keyboard and visual checks. Screen-reader and browser-specific behavior still warrant manual review.

Capture the production screenshots with:

```bash
AIRWISE_CAPTURE_SCREENSHOTS=1 npm run test:e2e
```

Screenshots go to `artifacts/phase-2/`. Git ignores the PNGs and Playwright-generated reports. See the [capture index](../artifacts/phase-2/README.md).

## Phase 3 account and SQL checks

With an isolated local Supabase stack and CLI 3.4.0:

```sh
supabase migration up
supabase db lint --schema airwise,public --fail-on warning
supabase test db
```

The pgTAP test applies real database roles and synthetic JWT subjects. It checks cross-owner reads and writes, owner reassignment, reference grants, invalid inputs, transaction rollback, idempotent retry, stale revisions, cascade and guest denial.

The guest Playwright configuration explicitly clears Supabase variables for its web server. The account suite requires a disposable loopback Supabase instance and its public URL and publishable key in the process environment. It runs on app port 3193 and reads confirmation emails from local Mailpit. Set `AIRWISE_TEST_MAILPIT_URL` if the local stack selects a different port.

```sh
# Load only NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# from your disposable stack before running this command.
npm run test:e2e:cloud
AIRWISE_PHASE3_SCREENSHOTS=1 npm run test:e2e:cloud
AIRWISE_PHASE3_SCREENSHOTS=1 npm run test:e2e
```

The cloud suite runs without traces, so the test runner does not store request recordings containing Auth emails or one-time credentials. The visual captures use synthetic account data.

## Phase 4 environmental verification

`npm run test` exercises provider parsing, scientific metadata, timing, cache behavior and React loading/refresh logic. The standard Playwright suite intercepts the same-origin environmental endpoint with synthetic, documented fixtures. No production test mode or provider override is exposed.

```sh
AIRWISE_PHASE4_SCREENSHOTS=1 npm run test:e2e
npm run test:e2e:cloud
npm run build
npm start
```

The cloud suite verifies environmental rendering alongside the authenticated profile journey while the environmental response itself is controlled. For live verification, start the real production app with provider network access and open the dashboard. Select Delhi and another supported city in Preview a city. Inspect the real same-origin JSON endpoint and compare its city, units, timestamps and plotted range. Provider smoke tests are separate from CI. [Provider research and live smoke](DATA_PROVIDERS.md) · [Phase 4 report](PHASE_4_REPORT.md)

## Phase 5 planner

Use `npm run test` for deterministic engine, route and repository coverage, plus React interactions. Scenario tests model six synthetic personas and compare elevated, moderate, partial, stale, uncertain and missing evidence. A generated routine suite verifies deterministic output, immutability, duration and restriction invariants. Route tests control only the environmental and account boundaries.

```sh
AIRWISE_PHASE5_SCREENSHOTS=1 npm run test:e2e
npm run test:e2e:cloud
```

The guest browser suite runs the onboarding and planner journey using synthetic fixtures. It also exercises the real route’s origin, city and input validation. The cloud suite uses local authentication and profile persistence and controlled environmental decisions for account-isolation tests. Use a separate production launch for the live provider smoke. See [Phase 5 report](PHASE_5_REPORT.md) and the [screenshot index](../artifacts/phase-5/README.md).

## Phase 6 indoor guidance and alternatives

`npm run test` covers household eligibility, urgent suppression, conditional modes, comparison constraints, validated inputs, checklist storage and user interactions. `AIRWISE_PHASE6_SCREENSHOTS=1 npm run test:e2e` captures the household and transportation journey against controlled fixtures. The main browser suite does not require upstream network access. Test the separate live environment through the production app. See the [Phase 6 report](PHASE_6_REPORT.md).

## Phase 7 impact simulator

Vitest verifies source integrity, manual arithmetic, compatible gas/boundary pairs, allocation, frequency, positive and negative differences, missing inputs, revision invalidation and final-result rejection. The browser workflow covers onboarding, Alternatives handoff, interactive recomputation and outdoor reference and outage states. The separate standalone API test exercises the same engines without profile or external inputs.

```sh
AIRWISE_PHASE7_SCREENSHOTS=1 npm run test:e2e
npm run test:e2e:cloud
npm run build
```

The fixture captures and separate live production reference results are documented in the [Phase 7 report](PHASE_7_REPORT.md) and [screenshot index](../artifacts/phase-7/README.md).

## Phase 8 assistant

`npm run test` includes the versioned 54-question evaluation, adversarial grounding cases and UI cancellation. `npm run test:e2e` covers public Assistant, contextual explanations and keyboard navigation with Gemini explicitly disabled. `npm run test:e2e:ai` runs an isolated loopback-only production server with fake credentials and a preloaded test transport. It exercises the actual SDK adapter, authorization, quota fallback, semantic rejection and an accepted fixture. It never sends a request to Google. The regular authenticated test remains deterministic.

```sh
AIRWISE_PHASE8_SCREENSHOTS=1 npm run test:e2e
AIRWISE_PHASE8_SCREENSHOTS=1 npm run test:e2e:ai
npm run test:e2e:cloud
```

A live Gemini check requires a separately permitted adult development environment and valid credentials. See the [integration guide](GEMINI_INTEGRATION.md) and [Phase 8 report](PHASE_8_REPORT.md).

## Phase 9 production release journey

`npm run test:e2e` includes the complete synthetic demo, saved-profile isolation, preview city alignment, elapsed fallback expiry and browser security headers. It retains the earlier onboarding, offline, keyboard, impact and adversarial regressions. Browser fixtures intercept only the test browser's environmental route. The production demo uses the actual public provider and makes no automatic Gemini call.

`AIRWISE_PHASE9_SCREENSHOTS=1 npm run test:e2e -- phase9.spec.ts` captures landing, onboarding, fixture dashboard, fixture plan, indoor, sustainable comparisons, Impact, Assistant welcome, conversation and evidence, three mobile views and the controlled provider outage under `artifacts/phase-9/`. Generated binaries are ignored by Git. A separately named live dashboard capture documents the real provider smoke.

## Phase 10 release verification

The committed CI definition uses Node 24 and the npm lockfile. Chromium browser tests, optional disposable account regression, mocked provider transport and separate live environmental smoke run in local production mode. Hosted verification is a separate gate. See [Production verification](PRODUCTION_VERIFICATION.md) and the [local fixture screenshot selection](screenshots/README.md).
