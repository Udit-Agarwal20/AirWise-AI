# Phase 2 implementation plan

1. Record Phase 1 lint, type check, script inventory and production build. Preserve the existing route groups, navigation and source specs.
2. Bundle a verified India city catalogue. Define strict schemas for location, lifestyle, routine, transportation, household and budget.
3. Add an asynchronous repository contract, versioned local adapter and profile service. Load and update the single saved profile through React context.
4. Build six-step onboarding and reuse the form controls and activity editor in Settings. Use explicit save, cancel and delete actions.
5. Show the saved profile in the workspace where relevant. Keep environmental data, recommendations and estimates in their unavailable states.
6. Exercise validation and persistence in Vitest and user journeys in Chromium. Audit selected app states with axe and capture desktop/mobile production screenshots.
7. Record validation, privacy boundaries and the Phase 3 handoff.

Phase 2 uses manual city selection and local guest storage. The later Phase One research report defines the phase order used here. See [Phase 2 report](PHASE_2_REPORT.md) for the differences from the original release table.

## Phase 3

1. Keep the existing guest experience and repeat its baseline checks.
2. Define the owner-scoped database tables, seed data, RLS matrix and atomic profile contract.
3. Add optional server-mediated account routes and select repositories in the existing provider.
4. Surface the separate browser and account copies, confirmation, revision conflicts and sign-out in the UI.
5. Run the guest and authenticated verification separately with synthetic fixtures. Record any environment constraints.

## Phase 4

1. Verify provider terms, supported parameters, returned structure and samples for representative catalogue cities.
2. Build a typed provider adapter, environmental contract, clock-based freshness rules and bounded public cache.
3. Connect saved and temporary preview locations to dashboard and Plan views.
4. Test deterministic data and outage paths, then separately capture a real-provider production run.

## Phase 5

1. Verify authoritative guidance and record an environmental and profile regression baseline.
2. Create the deterministic timeline, rule catalogue, evidence assessment, and result validator.
3. Run the planner via a private route over authoritative environmental data. Add browser-local guest tracking and account-scoped session tracking.
4. Integrate generation, optional adaptations and review into the Plan and dashboard. Verify fixture and live journeys separately.

## Phase 6

1. Verify indoor guidance and practical transport sources, including Indian emergency and monitoring references.
2. Build deterministic indoor and alternatives engines with strict contracts, independent checks and curated versioned evidence.
3. Connect a tab-local household assessment and comparison workspace. Keep explicit guest checklist states in a separate bounded store.
4. Integrate the dashboard, planner deep links and a revision-bound, qualitative Impact handoff. Verify through fixture and live production runs.

## Phase 7

1. Verify source values, units, licence notices, reporting boundaries and geographic scale.
2. Add versioned factors, a pure transportation calculator and an independently checked outdoor proxy.
3. Reuse the Phase 6 handoff in a tab-scoped editor, expose provenance and add the dashboard scenario summary.
4. Exercise fixture and live production journeys separately. Preserve earlier phase regressions and record the Phase 8 contract.

## Phase 8

1. Recheck the Gemini model, SDK, schema, pricing, age limits and data terms.
2. Add local intent routing, curated context and the closed, authorized synthetic provider adapter.
3. Integrate explanations, emergency bypass and cited fallback into the existing workspace.
4. Refine Impact presentation and audit the focus-only skip link.
5. Verify the evaluation dataset, cross-account isolation, SDK fixture, full regression and production build.

## Phase 9

1. Establish development and production baselines, including disposable account and database checks.
2. Verify data boundaries and independent CO₂ examples. Fix freshness, context routing, security headers, deadlines and usability issues.
3. Refine the Assistant, bring the dashboard brief forward and exercise the sample persona using existing engines.
4. Verify the release journey, reproduce production checks, measure representative pages and prepare the Phase 10 handoff.
