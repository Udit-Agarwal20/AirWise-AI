# Alternatives data contract

The strict input contains a validated profile, a partial map of per-option yes/no/unknown answers, the existing planner environmental summary or null, and the optional household assessment. No provider payload, free-text recommendation or numeric environmental benefit enters the feature.

Output comparison records have a catalogue ID, feasibility status (reported or conditional), and whether the option can be passed to future impact work. A strict validator rejects non-applicable IDs, duplicate records, injected copy and manufactured numbers. The read-only catalogue adds baseline category, approved explanation, explicit conditions, separate qualitative emissions and exposure descriptions, cost, convenience, evidence IDs and unknowns. Positive availability is user-reported and still conditional on practical checks.

The versioned impact handoff includes the profile revision, city, original commute mode, selected mode, known one-way distance and frequency, optional user-entered shared-vehicle occupancy, relevant commute slot ID and environmental provenance/freshness. Missing numbers stay null. It lives in the current tab and becomes unavailable if its revision or feasibility changes. The UI displays only inputs. No factors or results are generated.
