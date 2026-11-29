# Production verification

This document separates the local production build, controlled production-browser suites and hosted verification. A verified deployment URL, deployment ID and source SHA will appear in [Project links](../submission/PROJECT_LINKS.md) when available.

## Local verification

Use the lockfile and Node.js 24. The CI workflow runs the install, lint, typecheck, Vitest and guest build. The Chromium suite starts a separate production server and performs guest workflow, impact, Assistant, responsive and error checks. Account verification uses a disposable loopback Supabase stack. Mocked Gemini uses synthetic requests and controlled transport.

| Check | Local evidence |
| --- | --- |
| Install and static checks | `npm ci`, lint, typecheck and `npm run build` passed on Node 24.15.0. |
| Vitest and production Chromium | 245 unit and component tests passed, including 54 Assistant evaluations. The 24 Chromium journeys cover guest profile persistence, responsive layout, calculations and the complete demo. |
| Mocked Gemini | The private synthetic provider test passed with mock transport. The locator regression was corrected to target the visible developer form and assert uniqueness. |
| Disposable Supabase | One authenticated Chromium journey passed. Database migration status, schema lint and pgTAP passed. |
| Production smoke | All nine primary routes and guest-only endpoints verified locally. The browser reported no page errors in the smoke. The build serves frame-ancestors and no-referrer headers, and the optional profile API returned an unavailable no-store response without account configuration. |
| Real outdoor data | Delhi and Bengaluru both returned 200 from the actual provider, with 110 forecast points each in this sample. The UI disclosed the 45 km regional model and unknown issuance. The API returned `Asia/Kolkata`, US AQI and PM2.5 in μg/m³. This was a loopback production build. |
| Scientific regression | Five return commutes at 10 km one way, one occupant and the 0.127 kg CO₂ vehicle-km factor produce 12.7 kg per active week. At 12 km one way the 0.015161 kg CO₂ passenger-km bus factor produces 1.81932 kg. The 10.88068 kg difference is about 85.7%. The demo displays 10.88 kg as a potential difference and reproduces it in the grounded Assistant. |
| Mobile and accessibility | Production Chromium covered 320, 390, 768, 1024 and 1440 px and selected axe scenarios. The original artwork passed visual and axe inspection at 390 and 1440 px. WebKit passed a 390 px demo and keyboard smoke. Firefox has the host-launch limitation recorded in Phase 9. Physical-device checks are pending. |

## Hosted preview and production

For each approved deployment, record UTC time, scope, project, URL, deployment ID, revision SHA, Node and build result, optional feature gate status and whether an unauthenticated reviewer can access it.

1. In a signed-out browser, confirm HTTPS, release headers and all nine primary routes. Onboarding, Settings and the dashboard should use the browser profile. Check preservation after reload and switching preview city.
2. Select Delhi and Bengaluru through the production dashboard. Confirm HTTPS and the selected city, time zone, US AQI, pollutant units, validity time and approximately 45 km modeling disclosure. Check the source link and unknown model issuance. Distinguish a model or server error from a usable forecast. Use an isolated fixture for an outage.
3. Generate a real daily plan, leave fixed commitments unchanged, update the household assessment and move a conditional travel option into Impact. Check the cited methodology and the separate outdoor concentration-time scenario. Open the Assistant and verify that its explanation matches the authoritative Impact result.
4. Start and exit the synthetic demo in a second browser context, then repeat with a guest profile present. Verify segregation and absence of external Gemini and automatic cloud writes. Confirm that the public app uses the local Assistant and exposes the expected unavailable optional account path.
5. At 320, 390, 768, 1024 and 1440 px, check focus, navigation, form interaction and chart captions. Ask the owner to check the composer, mobile keyboard, bottom tabs, last action and touch interaction on a physical device. Record browser engine and any unexercised checks.
6. Review deployment and browser output for unexpected errors. Capture the required hosted shots in the ignored `artifacts/phase-10/` directory. Record fixture versus live evidence and retain only reviewed public extracts.

The current release has no hosted verification evidence yet. The physical-device keyboard check and production-layer quota behavior also remain pending.
