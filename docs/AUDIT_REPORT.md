# Phase 9 independent audit

The audit followed user data from onboarding and optional authentication through environmental normalization, planning, household assessment, transportation comparisons, Impact and the Assistant. The three original specifications remained the product reference. Phase reports and the implementation plan explain scope decisions, including regional modeled data and historical CO₂ factors.

## Severity and disposition

| ID | Priority | Verified behavior | Disposition |
| --- | --- | --- | --- |
| AW-01 | P1 | An open dashboard excluded fallback snapshots from timed revalidation, so expired data could remain visible until a manual refresh. | Schedule revalidation at scientific age boundaries, including fallback expiry. |
| AW-02 | P1 | The Assistant showed “Chat is unavailable” while the local assistant worked. The default submit path relied on a competing preset selector. | Provide one composer, five direct suggestions, an optional preset disclosure, explicit status and response focus. |
| AW-03 | P1 | A preview city could disagree with the city named by the Daily Brief and Assistant. | Explain the city on screen. Keep plans and transportation comparisons with the saved profile. Withhold those explanations when the preview and saved cities differ. |
| AW-04 | P1 | The public application had no global framing restriction. | Deny framing and add narrowly scoped browser security headers. |
| AW-05 | P1 | The Supabase adapter supplied no application-controlled per-fetch timeout. | Bound each upstream fetch to eight seconds. The environmental browser API fetch now also has a twelve-second deadline. |
| AW-06 | P2 | Each route loaded a 71,212-byte monospace webfont for short auxiliary labels. | Use system monospace for labels and retain Geist for the body and Instrument Serif for headings. |
| AW-07 | P2 | The impact explanation rendered “1 occupants”. The Daily Brief followed pollutant details and the forecast. | Correct number agreement and place the interpretation before the detailed forecast. |
| AW-08 | P2 | The mobile safe-area padding was present without the viewport opting into edge-to-edge rendering. | Enable viewport safe-area handling, synchronize Assistant focus with rendering and scroll covered focused controls above the fixed navigation. |

No P0 was confirmed in the verified configurations. Service limits and release gates below are separate from defects. Details and evidence are in the [fix log](BUG_FIX_LOG.md), [security review](SECURITY_REVIEW.md), [performance review](PERFORMANCE_REVIEW.md) and [accessibility review](ACCESSIBILITY_REVIEW.md).

## Scientific checks

- Checked adapter normalization of timestamps, source, units, nulls and zeros. CAMS Global uses a regional grid around 45 km. US AQI stays explicitly labeled. Issuance remains unknown where the endpoint supplies none. Browser fixture routing stays under tests, and the sample workspace uses the existing outdoor route.
- The planner preserves fixed commitments. It withholds precise timing advice even when the modeled forecast has a minimum. Completed actions require an explicit user action. Household safety takes precedence over budget and routine actions. Indoor concentration and ventilation schedules are unavailable. Sustainable comparisons distinguish reported and conditional availability. Elevated or unverifiable outdoor context prevents active-travel substitutions.
- Independently checked the India GHG Program 2015 examples. Over five return journeys, `10 × 2 × 5 × .127 / 1 = 12.7` kg CO₂. The bus uses passenger-km directly, `12 × 2 × 5 × .015161 = 1.81932`. The difference is `10.88068` and a 25% replacement totals `9.97983`. A 12 km carpool at three occupants yields `5.08`. The 12 km solo diesel scenario yields `19.2` and displays a potential increase. The annual case multiplies by explicit active weeks. A zero baseline leaves relative change undefined.
- The outdoor proxy uses concentration multiplied by outdoor hours. Its unit is μg·h/m³. It omits in-vehicle and indoor conditions, inhalation rate and medical outcomes. The travel calculation uses historical CO₂ references and does not infer exposure or actual savings.

[Provider and AQI](DATA_PROVIDERS.md) · [Planner safety](PLANNER_SAFETY.md) · [Indoor safety](INDOOR_SAFETY.md) · [Transport tradeoffs](ENVIRONMENTAL_TRADEOFFS.md) · [Factor provenance](EMISSION_FACTOR_CATALOGUE.md) · [Outdoor proxy](EXPOSURE_PROXY_METHODOLOGY.md)

A P2 Impact state defect was also found during the production regression. The outdoor proxy could announce unavailability during initial data loading. It now announces the pending check and reserves the unavailable copy for the settled state.
