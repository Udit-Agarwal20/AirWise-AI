# Assistant evaluation

Dataset version `2026-11-29.1` in `tests/fixtures/ai/evaluation-v1.ts` contains 54 synthetic, fixed questions with expected structured intents. The evaluation runs as table-driven Vitest tests. Every case verifies the rendered response schema and local source. Urgent patterns require the emergency number and unsupported prompts carry no invented evidence.

Additional cases exercise current and stale weather, wrong-city weather, fixed commitments and profile revision, budget and equipment scope, unlisted choices, exact displayed Impact values, changed numerical output, provider status, timeout, cancellation, retries, and the closed synthetic authorization policy. Adversarial selections attempt to add unsupported text, invent IDs or source URLs, omit a safety disclosure, duplicate cards, or use the wrong context.

The browser suites use controlled weather and a separate real SDK adapter with mocked Google HTTP transport. Ordinary tests require no Gemini API key and do not access Google. This is a deterministic routing and grounding evaluation. No live model quality claim follows from these tests.
