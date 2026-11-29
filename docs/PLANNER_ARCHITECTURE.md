# Daily planner architecture

The planner is a pure TypeScript module. The server route authenticates or validates the guest request, resolves a catalogue city, retrieves normalized data through the Phase 4 environmental service, and runs the same planner used by deterministic fixtures. The engine takes an explicit UTC clock value. No global clock, randomness, or browser APIs participate in rule decisions.

1. Validate the profile projection, revision, city and date. Build the daily schedule using the profile’s IANA timezone.
2. Expand applicable weekday slots and previous-day carryover. Keep the original identifier, local start, duration, category, location, fixed or flexible status, and saved constraint. Detect overlaps without changing the schedule.
3. Assess environmental evidence separately from severity. A mismatched city blocks generation. Outage, stale, unknown or incompatible evidence allows general guidance.
4. Evaluate each curated rule’s activity, timing, feasibility and evidence requirements. Apply preservation, overlap, free-text and budget constraints before ranking.
5. Select at most one eligible suggestion per activity in deterministic priority and ID order. Consolidation appears on the first eligible errand only.
6. Validate the plan’s schema and independently verify authoritative context, original activities, fingerprints, action eligibility and IDs before returning it.

The dashboard and Plan share the selected environmental city. Plan generation is explicit and cancellable. Decisions remain optional. The dashboard shows upcoming original activities and applicable suggestions. There is no automatic profile or routine update.

The engine exposes versioned decisions and guidance IDs for future explanation or impact features. Those consumers should retain the original constraints and timing restriction. Local civil scheduling preserves displayed wall-clock slots across daylight-saving transitions. Ambiguous or missing wall-clock times are not resolved to an exact instant in this phase.
