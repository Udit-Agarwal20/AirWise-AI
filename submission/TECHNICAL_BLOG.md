# Building AirWise AI, from a regional forecast to an everyday decision

Urban winter air pollution often forces a small negotiation with the day. Work begins at a fixed time. A trip to the shops might move. Cooking needs to happen, and the available ventilation or filtration depends on the home. We wanted an air-quality workspace that starts with those constraints.

## What the research changed

Our India-first research separated three different quantities. Outdoor air quality describes conditions at a place and time, subject to the resolution and limitations of the source. A concentration-time calculation can compare a limited outdoor scenario under stated assumptions. A road emissions estimate allocates a historical factor to a travel scenario. Each has its own units and cannot substitute for the others.

Open-Meteo provides modeled CAMS Global estimates, with a grid around 45 km, for the supported cities. The daily workspace retains the US AQI standard, original source, timestamp, units and unknown model issuance. The dashboard tells the reader when a value is missing, partial, stale or unavailable. Zero concentrations remain legible as zero. Without model issuance and local monitoring context, the guidance avoids precise safe-hour claims.

## How the build evolved

The first phases established the Next.js interface, guest onboarding, local profiles and the optional Supabase repository. An environmental adapter then normalized the provider response with Zod and kept a short, process-local cache. Separating model data from the user profile made it possible to preview another city without silently moving a household or its plan.

The planner expands weekly slots in their configured time zone and protects fixed commitments. Its rule catalogue uses weather context and personal constraints to propose optional adjustments. Household guidance, transport comparison and calculation use separate deterministic modules. The indoor tool can explain source control, existing equipment and conditions for trying an action. The transport comparison distinguishes availability reported by the user from a conditional possibility.

The Impact simulator uses an explicit factor catalogue and recomputes results from the entered assumptions. With ten one-way kilometres, five return commutes and one occupant, the historical petrol hatchback factor produces `10 × 2 × 5 × 0.127 = 12.7 kg CO₂` per traveller per active week. The example intracity diesel bus travels twelve one-way kilometres, giving `12 × 2 × 5 × 0.015161 = 1.81932 kg CO₂`. The bus factor is per passenger-km, so the calculation requires no further occupancy adjustment. The difference rounds to 10.88 kg CO₂, about 85.7% for that hypothetical comparison. Factor year and scope are visible in the UI. The outdoor proxy is displayed separately from the transport result and gives no estimate of inhaled dose.

## Why the public Assistant is rule-based

The application can give deterministic explanations from the same results used by the dashboard, planner, household guidance and Impact. Approved cards carry the wording, source links and scientific caveats. As a result, questions can be answered locally and calculations remain traceable to their inputs.

There is a separate, private Gemini adapter. Its closed selection schema allows the model to choose the presentation order of approved cards from synthetic context. Schema and semantic checks preserve required evidence and limits. The SDK path passed tests against mocked transport. Live Gemini remains unverified and the guest release scope leaves external Gemini processing disabled.

## What release verification taught us

Several issues appeared only on a full production browser journey. A tab on a stale fallback needed to reassess it when its scientific age limit expired. The Daily Brief and Assistant needed to follow the city being previewed while preserving the saved profile. On mobile, focus and final actions needed room above the fixed bottom navigation. The full regression follows the sample persona from the dashboard through planning, household choices, a transport scenario, calculation and the grounded explanation.

The test approach combines unit and component tests, synthetic provider fixtures, disposable Supabase verification and separate live environmental smoke checks. Negative cases cover untrusted inputs, missing context and invalid provider selections. Security review is part of the release process, including public-source screening and no-store responses where personal data is involved. Browser and local integration coverage complement each other.

## What remains

Regional modeled data can benefit from separately verified station observations. Supported vehicle types are limited by credible comparable factors. A hosted release must verify provider quotas, mobile behavior, gate configuration and recovery when a provider is down. Any future public account release needs an explicit identity-deletion process.

AirWise AI was developed using Codex. The current submission status and verified URLs are recorded in [Project links](PROJECT_LINKS.md).
