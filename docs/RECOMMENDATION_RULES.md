# Recommendation rules

The engine uses rules version `1.0.0+2026-11-29.1`. Priorities are product ordering, with stable rule ID tie-breaking. The numbers carry no clinical meaning.

| Rule | Inputs and exclusions | Benefit |
| --- | --- | --- |
| `indoor-exercise` | Upcoming flexible outdoor exertion and suitable current, same-city elevated AQI. An existing suitable indoor option is conditional. | Potential outdoor exposure reduction |
| `lighter-activity` | Upcoming flexible outdoor exertion. Applies under poor local observations or official advice, including when the provider is down. | Potential outdoor exposure reduction |
| `commitment-wait` | Fixed school or work. Indoor remote work is excluded. The commitment remains intact. | Reduced optional outdoor waiting |
| `occupational-break` | Outdoor worker with an outdoor work slot. Any break or alternate break area needs employer approval. | Reduced optional worksite exposure |
| `trip-option` | Flexible private travel, alternatives marked available, some mode flexibility and budget/effort that permits a conditional option. | Potential reduction in private vehicle travel |
| `avoid-idling` | Private car commute. Applies only when safe, parked and allowed. | Avoidable emissions |
| `combine-errands` | At least two upcoming unconstrained flexible errands. Essential stops stay as entered. | Fewer separate trips or inconvenience |
| `avoid-optional-smoke` | Indoor cooking. Applies only where an optional smoke source exists. | Potential reduction in indoor-source exposure |

Rules that adapt an activity are suppressed for overlaps, in-progress activities, fixed commitments or fixed household preferences. An explicit saved free-text constraint suppresses activity suggestions because its meaning cannot be verified. A free-only profile excludes the conditional-fare option. Potential exposure and emissions benefits are distinct. See [Evidence catalogue](EVIDENCE_CATALOGUE.md).
