# Allocated transport emissions

For each one-way leg, multiply kilometres by the matching factor in kg. For vehicle-km factors, divide by the user-entered occupancy including the driver. For passenger-km factors, use the factor directly. Convert g factors to kg by dividing by 1,000. Compare only matching gas, boundary and geography. Walking, cycling and removed remote journeys can represent zero direct commute tailpipe emissions. Other emissions remain outside that boundary.

If B and A are the baseline and alternative emissions per one-way leg and R is the replacement fraction, the scenario is `B × (1−R) + A × R` per leg. Difference equals baseline minus scenario. A negative difference is a potential increase. Relative difference is undefined for a zero baseline. The UI rounds separately from the engine.

The projection multiplier is one leg per journey, one or two legs per commute day, and legs per day × user-selected days for a week. Annual projections multiply the weekly pattern by explicitly entered active weeks. The average month divides that annual total by 12. A return trip assumes both legs are the entered one-way distance for the given mode. These are alternative views of one scenario.

## Independent worked examples

- A 10 km hatchback commute with one occupant, 5 days per week and two legs per day yields `10 × 0.127 × 10 = 12.7 kg CO₂/person/week`. Intracity diesel bus at 12 km yields `12 × 0.015161 × 10 = 1.81932 kg`. Full replacement gives a potential difference of **10.88068 kg**. At 25% replacement, the result is **9.97983 kg** and the difference is **2.72017 kg**.
- The 12 km petrol hatchback alternative with 3 occupants gives `12 × 0.127 × 10 ÷ 3 = 5.08 kg` allocated to one traveller. That allocation says nothing about how many vehicle trips were displaced.
- At 48 active weeks, the first full replacement gives annual baseline **609.6 kg**, scenario **87.32736 kg**, and difference **522.27264 kg**. The corresponding average-month baseline is **50.8 kg**.
- A 12 km diesel sedan with one occupant yields `12 × 0.160 × 10 = 19.2 kg`, or a **6.5 kg potential increase** over the first baseline. A zero-distance baseline gives no defined relative change.

This scenario is neither an inventory nor a marginal transport-system estimate. Emissions from fuel supply, electricity, manufacture and other lifecycle stages are outside the shipped boundary. The replacement share, occupancy and kilometres are meaningful sensitivity inputs. AirWise reports no invented confidence interval or activity savings total. [GHG Protocol Scope 3 standard](https://ghgprotocol.org/standards/scope-3-standard)
