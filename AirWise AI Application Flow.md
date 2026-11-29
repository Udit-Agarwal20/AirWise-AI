**File equivalent:** `APP_FLOW.md` · **Version:** 0.1 · **Status:** Proposed MVP

This document defines the navigation, user journeys, screen states and decision logic for AirWise AI. It follows the PRD's P0 scope and separates optional features. Default audience: mobile-first Indian households.

# 1. Information architecture

```mermaid
flowchart TD
 A[Landing] --> B[Select city]
 B --> C[Set lifestyle and routine]
 C --> D[Dashboard]
 D --> E[Daily plan]
 D --> F[Indoor guidance]
 D --> G[Sustainable alternatives]
 G --> H[Impact comparison]
 E --> H
 E --> I[Action tracker]
 D --> J[Settings and profile]
 D -. P1 .-> K[AI assistant]
 J --> C
 I --> D
```

| Route | Screen | Primary action |
| - | - | - |
| / | Landing | Get started / try demo |
| /onboarding | Location and lifestyle | Save preferences |
| /dashboard | Air quality and today's overview | Generate plan |
| /plan | Personalized timeline | Accept or edit action |
| /indoor | Indoor air guidance | View feasible actions |
| /alternatives | Sustainable choices | Compare option |
| /impact | Baseline vs alternative | Review assumptions |
| /settings | Profile, privacy, data preferences | Save or delete data |
| /assistant | Optional AI chat | Ask a question |

Mobile navigation: Home, Plan, Indoor, Impact, Profile. Alternatives are accessible from Plan and Impact. On desktop, use a sidebar. Guest mode should remain available for the demo.

# 2. First-time onboarding

```mermaid
flowchart TD
 A[Get started] --> B{Location method}
 B -->|Manual| C[Select supported city]
 B -->|Consent| D[Request coarse location]
 D --> E{Permission granted?}
 E -->|No| C
 E -->|Yes| F[Confirm suggested city]
 C --> G[Routine and preferences]
 F --> G
 G --> H{Optional sensitivity and budget}
 H --> I[Review and save]
 I --> J[Dashboard]
```

Step 1: choose city manually or grant optional location permission. Never block manual selection. Step 2: choose routine template (student, commuter, household or custom), then add fixed/flexible slots and commute distance if known. Step 3: choose budget band and optional sensitivity flag; allow skip. Step 4: review preferences and continue as guest or sign in if persistence is desired. Show data use and deletion controls. Do not request diagnosis, exact address or children's names.

# 3. Dashboard and data states

```mermaid
flowchart TD
 A[Open dashboard] --> B[Load selected city]
 B --> C{Fresh cached data?}
 C -->|Yes| D[Display data with source and time]
 C -->|No| E[Fetch provider]
 E --> F{Valid response?}
 F -->|Yes| G[Normalize and cache]
 G --> D
 F -->|No| H{Last known data?}
 H -->|Yes| I[Show stale data warning]
 H -->|No| J[Show unavailable or labeled demo]
 D --> K[Generate plan]
 I --> K
 J --> K
```

Display a status card with AQI standard, source, observation or model label and timestamp. Forecast chart is conditional; missing hours appear as gaps. Do not render missing data as zero. On stale data, suppress time-specific recommendations and prompt refresh. On no data, offer general indoor/source-control guidance and explicitly labeled demo mode.

# 4. Daily routine planner

```mermaid
flowchart TD
 A[Generate plan] --> B[Validate routine and preferences]
 B --> C[Load air context and guidance]
 C --> D[Apply safety and feasibility rules]
 D --> E[Rank approved actions]
 E --> F{AI available?}
 F -->|Yes| G[Gemini explains approved actions]
 G --> H{Valid structured output?}
 H -->|Yes| I[Display personalized timeline]
 H -->|No| J[Use deterministic explanation]
 F -->|No| J
 J --> I
 I --> K{User choice}
 K -->|Accept| L[Track action]
 K -->|Edit routine| B
 K -->|Skip| M[Show next feasible option]
```

Each action card contains title, suggested time, reason, cost band, alternatives, evidence link and uncertainty. Fixed slots remain fixed. If no valid forecast exists, do not invent a cleaner time. If high pollution makes outdoor activity undesirable, offer indoor or lower-exertion alternatives. On conflict with user constraints, explain the trade-off rather than silently changing obligations.

# 5. Indoor and sustainable alternatives

```mermaid
flowchart TD
 A[Indoor guidance] --> B[Optional home context]
 B --> C[Rank source control actions]
 C --> D[Check outdoor air and combustion constraints]
 D --> E[Show ventilation and filtration guidance]
 E --> F[Mark action or view evidence]
 G[Sustainable alternatives] --> H[Enter baseline trip]
 H --> I[Select feasible alternative]
 I --> J[Check exposure and feasibility constraints]
 J --> K[Compare estimated emissions]
 K --> L[Review assumptions and choose action]
```

Indoor: group guidance into free actions, low-cost actions and optional equipment. Avoid unsafe blanket instructions about sealing windows or disabling ventilation. Sustainable choices: ask distance, mode and occupancy only when relevant; show feasibility constraints and allow users to decline. Never equate lower emissions with lower personal exposure.

# 6. Impact comparison flow

```mermaid
flowchart TD
 A[Select baseline and alternative] --> B[Validate distance and units]
 B --> C{Verified factors available?}
 C -->|Yes| D[Calculate estimated emissions]
 C -->|No| E[Show qualitative comparison only]
 D --> F[Show difference and assumptions]
 E --> G[Show unknown value]
 F --> H[Optional outdoor exposure proxy]
 H --> I{Comparable PM2.5 and time data?}
 I -->|Yes| J[Compute concentration-time proxy]
 I -->|No| G
 J --> K[Show separate metrics]
 G --> K
```

Impact screen shows baseline, alternative, estimated CO2e difference, factor source/version, distance and occupancy assumptions. Outdoor exposure proxy is a separate panel, with limitations and no inferred health outcome. A negative emissions difference is displayed honestly. Never report personal AQI reduction.

# 7. Screen states and UI contracts

| Screen | Loading | Empty/error | Success |
| - | - | - | - |
| Dashboard | Skeleton with city | No data, retry, or stale timestamp | Labeled conditions and trend |
| Plan | Progress with cancel | Rule-based fallback; missing data warning | Timeline and action cards |
| Indoor | Guidance skeleton | General approved tips | Prioritized home actions |
| Impact | Calculation indicator | Missing factor or input | Separate metrics and assumptions |
| Profile | Save indicator | Inline validation, preserve inputs | Saved confirmation |
| Assistant (P1) | Thinking indicator | Safe fallback or retry | Answer with sources |

# 8. Example end-to-end journey

Illustrative fixture, not live data: a Delhi caregiver selects a fixed school trip, flexible evening walk, and low budget. The dashboard displays a clearly marked severe-pollution demo scenario. The plan preserves the school trip, recommends reducing strenuous outdoor activity, and suggests a feasible lower-emission commute option only if available. The indoor screen prioritizes smoke-source control. The impact screen compares the selected commute modes using verified factors if available. The user accepts one action and sees it marked complete. If the AI fails, the same approved actions remain visible with template explanations.

# 9. Edge cases and acceptance checks

- Location denied: manual city still works.

- No forecast: no invented best time; general conservative plan.

- Mixed AQI standards: separate labels; never silently merge.

- Fixed routine conflicts: preserve obligation and show trade-offs.

- Severe pollution: no encouragement of strenuous outdoor activity for emissions savings.

- Missing emission factor: show qualitative comparison, not zero.

- AI timeout or invalid output: deterministic plan remains available.

- Guest refresh: preserve non-sensitive preferences locally; no cross-account leakage.

- Sign-out: clear account-specific client state; delete profile on explicit request.

- Keyboard-only and small-screen navigation: all P0 actions reachable.

# 10. Optional post-MVP flows

Household switching, notifications, community actions, multilingual assistant and sensor integration are deferred until the core journey works reliably. Alert flows require consent, threshold definitions, freshness handling and opt-out. Community features require moderation and aggregation that does not expose household locations.
