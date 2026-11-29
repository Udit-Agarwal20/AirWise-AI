# AirWise AI

AirWise AI is an India-first air-quality workspace for urban households. Explore environmental conditions for supported Indian cities, save a weekly routine, and manage lifestyle, transportation and household preferences. Profiles can stay in the browser or use an optional account.

A city-wide AQI number leaves households to decide how to fit work, study, cooking and transport into the day. AirWise connects regional outdoor estimates to a saved routine, evidence-backed household options and transparent trip comparisons. It is designed for urban residents and households, including people with fixed commitments and limited budgets.

Try **Try the sample demo** on the landing page for a synthetic Delhi workspace. No account or profile setup is required. Use **Exit demo** to return to your own workspace. Demo actions last until exit or reload. The app retrieves outdoor conditions through the same Open-Meteo route used in the regular workspace.

```mermaid
flowchart LR
    UI[Next.js workspace] --> Profile[Browser or optional cloud profile]
    UI --> API[Validated App Router handlers]
    API --> Air[Open-Meteo CAMS Global]
    Profile -. Optional .-> DB[Supabase Auth and Postgres]
    API --> Plan[Deterministic planner]
    UI --> Engines[Household, transport and Impact engines]
    Plan --> Explain[Grounded local Assistant]
    Engines --> Explain
```

The stack uses Next.js App Router, React, TypeScript, Zod, Supabase for optional accounts, Vitest and Playwright. The UI uses Geist and Instrument Serif. The optional Gemini SDK adapter is server-only and limited to a separate, authorized synthetic demonstration. Public Assistant answers come from local rules and approved sources.

## Run locally

Use Node.js 24 and npm.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) to start setup or [localhost:3000/dashboard](http://localhost:3000/dashboard) to explore as a guest. Saved profiles stay in the current browser. Use Settings to edit or delete them. The app requires no environment variables.

## Environment configuration

| Setting | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Optional account mode. Use together, against the intended environment. |
| `AIR_QUALITY_CACHE_TTL_SECONDS` | Optional server cache TTL, default 1,800 seconds. |
| `AIRWISE_GEMINI_ENABLED`, `GEMINI_MODEL`, `GEMINI_API_KEY`, `AIRWISE_GEMINI_DEMO_TOKEN` | Optional private adult developer setup. Keep disabled in public environments. |

## Verify

```bash
npx playwright install chromium
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run test:e2e:ai
npm run build
npm start
```

The dashboard loads regional outdoor CAMS Global estimates through Open-Meteo and labels the US AQI scale. Select a temporary preview city or use the city saved in Settings. Forecasts and source attribution work without Supabase configuration. The keyless provider endpoint is for eligible non-commercial use. Set `AIR_QUALITY_CACHE_TTL_SECONDS` only to tune the default 30-minute cache. Open Daily Plan after saving activities to get optional adaptations with evidence and limitations. Guest state persists in the browser. Account plans stay in the current tab session. Visit Indoor for a tab-local household assessment and evidence-backed checklist. Sustainable Choices compares feasible options and can take selected inputs to Impact. Impact compares allocated transport emissions using cited historical India factors, with an independent outdoor concentration-time simulator. Scenarios stay in the current tab. Assistant and the Daily Brief explain approved data and decisions without external credentials. Gemini is an optional private adult developer demonstration with synthetic content only. See [provider setup and eligibility](docs/GEMINI_INTEGRATION.md).

[Environmental provider terms and configuration](docs/DATA_PROVIDERS.md) · [Phase 4 report](docs/PHASE_4_REPORT.md) · [Phase 5 report](docs/PHASE_5_REPORT.md) · [Phase 6 report](docs/PHASE_6_REPORT.md) · [Phase 7 report](docs/PHASE_7_REPORT.md) · [Phase 8 report](docs/PHASE_8_REPORT.md)

- [Phase 2 report](docs/PHASE_2_REPORT.md)
- [Domain model and city provenance](docs/DOMAIN_MODELS.md)
- [Profile architecture and privacy](docs/PROFILE_ARCHITECTURE.md)
- [Testing and screenshots](docs/TESTING.md)

## Optional account mode

Guest mode runs with the Supabase values unset. For optional email/password accounts, use a disposable local stack with Supabase CLI 3.4.0 and copy `.env.example` to `.env.local`. Fill the local API origin and its publishable key. See [Auth and troubleshooting](docs/AUTHENTICATION.md) for the exact configuration, signup, Mailpit and recovery workflow.

```sh
supabase start
supabase migration up
supabase db lint --schema airwise,public --fail-on warning
supabase test db
```

Run `npm run test:e2e:cloud` with the same disposable public values exported to the shell. The regular browser suite runs without credentials. [Database diagram and migrations](docs/DATABASE.md) · [Phase 3 test instructions](docs/TESTING.md) · [Phase 3 report](docs/PHASE_3_REPORT.md)

## Sample workspace

![AirWise AI landing page with the original cityscape](docs/screenshots/landing.webp)

| Daily plan | Indoor guidance |
| --- | --- |
| ![Fixed work and a flexible walk in the sample plan](docs/screenshots/sample-daily-plan.webp) | ![Household guidance with cooking and ventilation preferences](docs/screenshots/sample-indoor.webp) |

[Impact methodology and mobile Assistant](docs/screenshots/README.md) are also available in the gallery. The workspace images are local production screenshots with a synthetic profile and controlled fixture environmental data.

## Privacy and scientific boundaries

Guest profiles stay in the browser. A guest planning request sends the required routine and preferences to the same-origin planner for transient calculation. The sample demo runs the planner locally. The public Assistant uses approved evidence and application results without sending conversations to Gemini.

Open-Meteo provides regional modeled estimates from CAMS Global, produced by ECMWF. The app labels US AQI, the approximately 45 km grid, freshness and missing issuance. The planner keeps fixed commitments and uses outdoor context, schedule flexibility and constraints for optional adaptations. Indoor guidance prioritizes source control and uses household answers. Sustainable Choices labels conditional options and separates possible emissions and exposure tradeoffs.

[Data and attribution](docs/DATA_PROVIDERS.md) · [Planning](docs/PLANNER_ARCHITECTURE.md) · [Indoor guidance](docs/INDOOR_INTELLIGENCE.md) · [Sustainable Choices](docs/SUSTAINABLE_ALTERNATIVES.md) · [Grounding](docs/AI_ARCHITECTURE.md) · [Privacy boundaries](docs/AI_PRIVACY.md) · [Third-party notices](docs/THIRD_PARTY_NOTICES.md)

## Release candidate

The core guest workflow has been verified in a local production build, including a live Open-Meteo smoke test. The [public source repository](https://github.com/Udit-Agarwal20/AirWise-AI) contains the release code and verification workflow. A hosted application link is pending. Account behavior was exercised against disposable local Supabase. Gemini’s SDK transport was mocked and live Gemini remains unverified. Competition eligibility is pending organizer clarification. AirWise AI was developed with Codex.

Impact uses historical India GHG Program 2015 CO₂ factors. Vehicle-km values are allocated by occupancy and passenger-km values already use per-passenger activity. The separate outdoor PM2.5 concentration-time proxy is a scenario calculation. See the [methodology](docs/EMISSIONS_METHODOLOGY.md), [factor sources](docs/EMISSION_FACTOR_CATALOGUE.md) and [regional data limitations](docs/AQI_STANDARDS.md).

[Phase 9 report](docs/PHASE_9_REPORT.md) · [Demo script](docs/DEMO_SCRIPT.md) · [Screenshot references](docs/TESTING.md) · [Deployment preparation and Git isolation](docs/DEPLOYMENT_GUIDE.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md)

[Phase 10 verification](docs/PRODUCTION_VERIFICATION.md) · [Release gates](docs/RELEASE_CHECKLIST.md) · [Submission package](submission/PROJECT_OVERVIEW.md)
