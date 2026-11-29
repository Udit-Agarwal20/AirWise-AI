**File equivalent:** `PRD.md` · **Version:** 0.1 · **Status:** Proposed hackathon MVP

AirWise AI helps urban households turn air pollution information into practical, personalized actions that reduce avoidable exposure and support lower-emission choices. India-first, starting with Delhi NCR. This is a proposed specification based on the challenge brief; reconcile with the completed research report and official hackathon rules before freezing scope.

# 1. Problem and product vision

Existing AQI displays tell people how polluted the air is, but often leave them to decide what to do about school, commuting, exercise, cooking and ventilation. Families have different constraints, budgets and sensitivities. AirWise translates available air-quality data into a feasible daily plan, explains why each action is suggested, and makes the trade-offs visible.

**Value proposition:** Know your air. Adapt your day. Understand your impact.

The product distinguishes ambient air quality, potential exposure, and emissions. It does not diagnose illness, promise safe outdoor conditions, or claim that a household action changes citywide AQI by a measurable amount.

# 2. Users and jobs to be done

| Persona | Need | Example |
| - | - | - |
| Parent or caregiver | Manage school and outdoor activity around pollution | Adapt a child's afternoon play without missing school |
| Student or commuter | Fit lower-exposure and lower-emission options into fixed travel | Compare commute modes and timing |
| Household manager | Reduce indoor pollution without expensive equipment | Find low-cost cooking and filtration actions |
| Sensitive adult | Obtain conservative, practical guidance | Replace strenuous outdoor exercise with indoor activity |

Avoid collecting diagnoses or children's names. Optional broad sensitivity flags should be treated as private preferences, not clinical assessments.

# 3. Goals, non-goals and scope

**Goals:** Provide location-aware conditions with transparent source/time; produce a usable daily plan; give affordable indoor actions; compare sustainable alternatives; explain impact with honest assumptions; keep the app useful if AI or data providers fail.

**Non-goals:** Clinical advice, street-level route exposure guarantees, real-time indoor AQI without sensors, training a foundation model, crowdsourced pollution measurements, custom forecasting, and citywide AQI reduction predictions. Community feeds, push alerts, multilingual support and sensors are post-MVP unless core delivery is complete.

# 4. Functional requirements

| ID | Priority | Requirement | Acceptance criteria |
| - | - | - | - |
| FR-01 | P0 | Location onboarding | Manual city selection works without geolocation; explicit consent for optional coarse location |
| FR-02 | P0 | Air-quality dashboard | Shows AQI value and standard if available, PM2.5, source, data type, timestamp and stale/unavailable state; no fabricated values |
| FR-03 | P0 | Lifestyle profile | User sets time zone, routine slots, commute mode/distance, flexibility, budget and optional sensitivity; can edit or skip optional fields |
| FR-04 | P0 | Daily routine planner | Produces ordered actions for the user's routine, respects fixed activities, explains why and provides alternatives; deterministic fallback works |
| FR-05 | P0 | Indoor air assistant | Prioritizes source control and safe ventilation/filtration actions; never presents indoor readings without sensors |
| FR-06 | P0 | Sustainable alternatives | Compares feasible commute/activity options; does not encourage outdoor exertion during severe pollution solely to cut emissions |
| FR-07 | P0 | Impact simulator | Compares baseline vs alternative using documented factors; displays units, assumptions and uncertainty; unknown values remain unknown |
| FR-08 | P0 | Action tracking | User can accept, skip, or mark a recommendation complete; repeated completion is idempotent |
| FR-09 | P1 | AI chat | Answers questions from approved guidance and current context; cites source IDs; refuses unsupported medical or numerical claims |
| FR-10 | P1 | Household profiles | Add anonymous member labels and age bands; select active profile; enforce account isolation |
| FR-11 | P2 | Alerts and community | Opt-in alerts and privacy-preserving community features only after validation and moderation design |

# 5. Feature behavior

## Dashboard

Display the selected city, data freshness, AQI standard, pollutant concentrations, and forecast chart if available. Clearly distinguish measured observations from modeled forecasts. Show a primary action: Generate today's plan. Do not mix different AQI standards in a single unlabeled series.

## Daily plan

Inputs: city, time zone, routine slots with start/duration/flexibility, sensitivity preference, commute mode, budget and air-quality context. Output: time-ordered actions, reason, alternatives, cost band, evidence references, and any missing-data warnings. Preserve fixed obligations. Only recommend a lower-pollution time when a valid forecast supports it; otherwise provide conservative general guidance.

## Indoor guidance

Ask about cooking fuel, ventilation, filtration availability and budget only as optional inputs. Recommend reducing indoor smoke and avoiding incense, candles and smoking; use kitchen exhaust safely; use appropriate filtration where feasible. Ventilation recommendations must account for outdoor conditions and indoor combustion risks. Never suggest sealing a room with active combustion or relying on plants to clean severe smog.

## Alternatives and impact

Compare a baseline commute with a feasible alternative such as public transport, carpooling, remote work, or consolidated trips. Keep CO2e and PM2.5 exposure proxies separate. For outdoor segments with comparable concentrations, show concentration × time in µg·h/m³, not inhaled dose or health-risk reduction. Do not assume an indoor concentration or route-level pollution without data. Use versioned emission factors, occupancy assumptions and distance; label estimates.

## Assistant

Use the same recommendation engine and curated knowledge as the planner. AI explains and personalizes approved actions; it does not invent data or override safety rules. When users describe severe breathing difficulty or other urgent symptoms, direct them to urgent local medical care rather than generating a routine plan.

# 6. UX and nonfunctional requirements

| Area | Proposed acceptance target |
| - | - |
| Accessibility | Keyboard navigation, visible focus, readable contrast, AQI labels in addition to colors, mobile-first layout |
| Performance | Dashboard cached response target under 2 seconds; plan target under 10 seconds, fallback on timeout |
| Reliability | All P0 screens usable with fixture/demo data clearly labeled; stale data explicitly timestamped |
| Privacy | No precise address, diagnosis, child name or raw location history required; delete profile and saved plans |
| Security | Validate inputs, protect API keys, enforce row ownership, rate-limit AI calls |
| Explainability | Every action includes rationale and evidence ID or explicit uncertainty |
| Localization | English MVP, Indian city names, Asia/Kolkata default; architecture allows Hindi later |

# 7. Success metrics and validation

These are proposed acceptance targets, not measured results. Track anonymous or consented events: onboarding completion, plan generation success, action acceptance/completion, fallback rate and time to plan. Do not infer health outcomes from engagement.

- 100% of seeded safety-critical tests pass; zero invented readings or unsupported quantitative health claims.

- At least 90% of valid test profiles receive a feasible plan with three or more relevant actions where sufficient inputs exist.

- All displayed numerical impact estimates include units and factor provenance.

- Test with at least five representative scenarios: severe smog, fixed school trip, low budget, missing forecast and AI timeout.

# 8. Release plan and demo

**Phase 1:** Scaffold responsive UI, seed city and routine data, connect air-quality adapter and dashboard. **Phase 2:** Implement deterministic planner, indoor guidance, alternatives and impact. **Phase 3:** Integrate Gemini explanations, persistence, validation and tests. **Phase 4:** Deploy, test mobile and fallback demo, prepare submission.

Demo story: a Delhi household sees a clearly labeled severe-pollution scenario, keeps a fixed school trip, shifts a flexible outdoor activity only when supported by forecast, chooses a feasible lower-emission commute, reviews indoor guidance and compares estimated emissions. Show one AI timeout fallback and one missing-data state.

# 9. Decisions to validate before release

Confirm challenge deadline, mandatory tooling and submission rules on the official dashboard. Confirm data-provider access, attribution, AQI standards and freshness; validate guidance against public-health sources and emission factors against authoritative sources. Confirm whether accounts and AI chat fit the remaining time. Do not publish numerical claims or health guidance until reviewed.

Reference starting points: [WHO air pollution](https://www.who.int/health-topics/air-pollution), [CPCB](https://cpcb.nic.in/), [US EPA indoor air quality](https://www.epa.gov/indoor-air-quality-iaq), [Open-Meteo air quality](https://open-meteo.com/en/docs/air-quality-api). These are verification targets, not a substitute for the completed research report.
