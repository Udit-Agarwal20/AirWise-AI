# AirWise AI

**Turn regional air-quality information into practical daily decisions.**

An AQI reading can tell a household how polluted the air may be. It leaves people to decide what to do about work, exercise, cooking and travel. AirWise AI brings regional forecasts, routines and evidence-backed options together in a guest workspace for urban India.

Start with **Try the sample demo** to explore a synthetic Delhi profile without an account. A hosted link is pending Vercel verification.

## What you can do

- Explore modeled outdoor US AQI, pollutants and particulate forecasts.
- Plan around fixed commitments and review adaptations for flexible activities.
- Compare indoor guidance and transport options against the constraints you report.
- Model hypothetical commute emissions and a separate outdoor concentration-time comparison.
- Ask the rule-based Assistant to explain the evidence behind a result.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Guest mode requires no credentials. For a production preview, run `npm run build && npm start`. See [guest deployment configuration](docs/DEPLOYMENT_GUIDE.md) and [optional local account setup](docs/AUTHENTICATION.md).

## Architecture and safeguards

Next.js App Router, React, TypeScript, Zod, Tailwind CSS and Motion power the workspace. Same-origin route handlers normalize environmental data and support the deterministic planner. Household guidance, transport comparisons and impact calculations use validated inputs and auditable rules. Guests save their profile in browser storage. Guest planning sends the relevant routine and preferences to the same-origin planner for transient processing. The synthetic demo runs its planner locally.

Open-Meteo supplies regional modeled estimates from CAMS Global, produced by ECMWF. The dashboard labels US AQI, freshness, unknown model issuance and the approximately 45 km grid. Indoor air remains unmeasured. Impact uses cited historical Indian CO₂ factors to compare hypothetical scenarios. The separate outdoor concentration-time result describes an assumption-based scenario and cannot establish inhaled dose or individual health outcomes. [Data and attribution](docs/DATA_PROVIDERS.md) · [Planner safety](docs/PLANNER_SAFETY.md) · [Emissions methodology](docs/EMISSIONS_METHODOLOGY.md) · [Third-party notices](docs/THIRD_PARTY_NOTICES.md)

The public Assistant explains approved evidence and calculated results using local rules. The optional private Gemini adapter works on predefined synthetic context and has passed mocked transport testing. Live Gemini remains unverified. Public account mode and Gemini processing are disabled in the guest release configuration. [Security boundary](docs/SECURITY.md) · [Assistant design](docs/AI_ARCHITECTURE.md) · [Gemini adapter](docs/GEMINI_INTEGRATION.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md)

## Verification

```sh
npx playwright install chromium
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

[Optional provider and local database suites](docs/TESTING.md) · [Interface design system](docs/DESIGN_SYSTEM.md)

AirWise AI was developed with Codex as a personal educational hackathon project. PromptWars eligibility is pending clarification of the applicable development-tool requirement.
