# AirWise AI Phase 8 report

## Executive summary

Assistant now explains approved environmental data, daily plans, indoor guidance, travel comparisons and Impact scenarios with evidence and limitations. The full public experience works without Gemini credentials. Daily Brief and activity-specific explanations share the same context builder and renderer. The server-only Gemini adapter is restricted to an explicitly authorized local synthetic demonstration.

## Baseline and repository inspection

Before implementation, lint, typecheck, 168 Vitest tests, 17 guest Chromium tests and the production build passed. One authenticated Supabase and Mailpit journey passed on the disposable loopback stack. Migration checks, schema lint and the role-aware pgTAP file passed.

Reviewed the original PRD, Application Flow and System Architecture, AGENTS, README, npm manifest and lockfile, environment template, Phase 4–7 reports and the required implementation, environment, planner, indoor, comparison, impact, security, evidence and testing documents. Inspected the current route hierarchy, profile, weather and eligibility states, owner-scoped repositories, action treatment, approved guidance catalogues, existing calculation validators and Phase 7 visuals and tests. Read bundled Next.js Route Handler and client/server references. The Git root remains the parent home directory. All edits were scoped to AirWise AI.

## Gemini research, model and installation

Google's documentation as reviewed on 29 November 2026 lists stable `gemini-3.5-flash-lite`, including structured output. The official `@google/genai@3.6.1` SDK is pinned with its npm lockfile. It requires Node 22 or newer. The project was verified on Node 24. The other supported Flash variants were kept out of the allowlist. The installed SDK introduced 34 packages and npm's install audit reported zero vulnerabilities. Existing npm install-script policy blocked two optional or transitive install scripts. Builds and test fixtures passed under that policy. [Model](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) · [SDK releases](https://github.com/googleapis/js-genai/releases)

The adapter uses fixed-origin Gemini Developer API v1beta, structured JSON, a bounded timeout and one eligible retry. Quota errors, provider blocking and malformed responses map to deterministic explanations. Pricing and project quotas were reviewed. No paid resources or billing were enabled. The review also confirmed the under-18 audience prohibition and unpaid-service data review provision. Public deployment keeps provider access off. [Structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [Pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) · [Terms](https://ai.google.dev/gemini-api/terms)

## Context, grounding and privacy

A bounded local router recognizes supported topics and immediate safety reports. The context builder reuses normalized city and freshness logic, action eligibility, the plan review predicate, household guidance and feasible comparisons. It rechecks the current Impact estimate through the Phase 7 validator. All output values, evidence URLs, action conditions and limitations come from application logic.

The external request can contain only one of four predefined synthetic topics. The service validates same-origin bounded JSON, the separate random demo token and direct loopback. It then reconstructs approved synthetic cards before generation. Private records, identifiers, free text and conversation history do not enter prompts. The model supplies a closed selection with matching context, intent and card IDs. Independent validation rejects wrong or duplicate IDs, unsupported fields and omitted required disclosures. Emergency and medical requests stay deterministic.

The tab retains up to 12 turns in memory. A context change or account boundary clears the display. Private pending requests are cancelled when the scoped workspace unmounts or the user cancels. The assistant adds no cloud or local-storage history and makes no background Gemini calls. A production bundle scan found no Gemini server endpoint, fixture key, or credential configuration identifiers in browser JavaScript. [Architecture](AI_ARCHITECTURE.md) · [Contracts](AI_CONTEXT_CONTRACT.md) · [Retrieval](RETRIEVAL_AND_GROUNDING.md) · [Prompt version](PROMPT_ENGINEERING.md) · [Safety](AI_SAFETY.md) · [Privacy](AI_PRIVACY.md)

## User-facing details and Phase 7 refinements

- Assistant provides a supported-topic selector, bounded local questions, cited conversation cards, context state and clearing. The optional private demonstration explains provider status and supplies cancel, retry and clear.
- Daily Brief reuses current outdoor context and approved priorities, with a manual outdoor refresh. Plan explanations distinguish preserved commitments from conditional adaptations. Indoor and alternatives explanations retain availability and feasibility. Impact explanations reuse the verified estimate and exact displayed numbers.
- Impact’s primary change now uses two decimals for shorter periods and one for annual results, with detailed signed values retained in methodology. Historical Indian factors appear near the result. The original handoff and edited scenario have separate presentation. Selected factor labels wrap on mobile. Increase, decrease and zero have text and distinct restrained treatments. A direct results link reduces scrolling.
- The existing focus-only skip link also clips its unfocused state to avoid appearing in captures. A keyboard test verified focus on the link and transfer to main content.

## File inventory

| Area | Files |
| --- | --- |
| Assistant logic and provider | `lib/ai/{contract,config,context,intent,grounding,service,gemini}.ts`, `app/api/assistant/route.ts` |
| Shared safety and numbers | `lib/indoor/emergency.ts`, `lib/impact/presentation.ts` |
| Workspace | `components/assistant/{provider,workspace,explanations}.tsx`, Assistant route, workspace layout, Dashboard, planner, Indoor, Alternatives and Impact components |
| Styles and configuration | `app/{assistant,impact,globals}.css`, `.env.example`, npm manifest and lockfile, Playwright configurations, `.gitignore` |
| Evaluation and testing | Evaluation and SDK transport fixtures, assistant evaluation/unit/component tests, public and private browser tests, expanded cloud account journey, and exact primary plus detailed Impact regression assertions |
| Documentation | Eight Phase 8 technical references, implementation report, plan and status, README, testing and screenshot index |

## Evaluation and verification

| Check | Result |
| --- | --- |
| Lint and typecheck | Passed |
| Vitest | 245 passed across 17 files. The 54 evaluated synthetic questions all passed, with separate adversarial and semantic grounding tests. |
| Guest browser | 20 passed. The new journeys covered onboarding, local assistant, timing and medical boundaries, emergency override, Plan/Indoor/Alternatives/Impact explanations and the skip link. |
| Mocked SDK browser | 1 passed using the actual SDK adapter with a preloaded synthetic Google HTTP transport. It denied unauthenticated and forwarded requests, exercised quota fallback, rejected an unknown model-selected card and accepted an approved selection. |
| Authenticated browser | One journey passed using disposable real Supabase and Mailpit. An Impact explanation was visible for the owning account and absent after account switching. |
| Database | Migration status, schema lint and the existing role-aware pgTAP file passed. No migrations were added. |
| Production build | Passed in disabled-provider configuration and retained the nine original app routes. |
| Accessibility and responsive checks | Five widths from 320 to 1440 px, with zero axe violations in the scanned desktop and mobile states. Automated scans cover selected rules and states. |

All 16 screenshots were visually inspected. The mixed capture set contains deterministic displays and one explicitly labeled mocked provider fallback. [Screenshot index](../artifacts/phase-8/README.md) · [Dataset](AI_EVALUATION.md)

## Live Gemini status

Live Gemini verification is incomplete. The workspace had no configured Gemini key, model, or authorized private adult demo. No live request, actual Google latency measurement or token usage check was performed. The mocked SDK journey verifies the integration and fallback locally. It does not establish live model access.

## Completion, release boundary and remaining limitations

Phase 8 implementation and local verification are complete. The original three specification checksums match the baseline. No changes were staged, committed or pushed.

The original product specification proposes optional AI explanations. The public app implements these deterministically because the intended family and student audience conflicts with the provider terms for public API use. Public release should keep Gemini disabled and separately review audience eligibility, data processing and costs before considering a different mode. No conversation persistence, generalized chatbot, new cloud infrastructure or Phase 9 functionality was introduced.
