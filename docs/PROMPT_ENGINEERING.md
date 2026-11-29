# Prompt engineering

The trusted system instructions are versioned as `airwise-closed-selection-1`. They describe Gemini as an organizer of approved text, require mandatory IDs, and forbid inventing or changing environmental facts, clinical content and recommendations. Approved public cards are sent separately as bounded JSON. The prompt never includes a user message, instructions scraped from URLs, personal records or private tooling.

The structured JSON object has a closed field list and explicit intent, context and card ID enums. The model output is non-streaming. There is no fallback model. The application performs independent Zod and semantic validation before assembling any response. An invalid provider result is discarded in full. See [Grounding](RETRIEVAL_AND_GROUNDING.md).
