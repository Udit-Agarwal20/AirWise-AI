# Assistant architecture

The public assistant runs in the active workspace tab. It routes supported free-text questions locally or accepts a selected topic. The context builder reads already validated environmental, planning, indoor, travel and impact projections. The renderer assembles curated answer cards and evidence. It performs no actions or data writes. The dashboard, Plan, Indoor, Sustainable Choices and Impact reuse the same builder and renderer. The Daily Brief has a manual outdoor-refresh control and makes no model request.

The separate same-origin `POST /api/assistant` endpoint handles public deterministic questions about an optional catalogue city or private synthetic demonstration topics. Public city context comes from the existing server environmental service. Private workspace data is not accepted by the route. The external provider is created only after the demo configuration and server authorization pass.

The SDK can select approved cards for a synthetic example. A second application validator checks the schema, intent, immutable context identity, membership, uniqueness and required disclosures. AirWise renders all text and links. A failed validation, unavailable provider or emergency uses deterministic output.

The provider module is server-only. There is no external search, streaming, retrieval service, function calling, AI-generated value or transcript persistence. [Context contract](AI_CONTEXT_CONTRACT.md) · [Grounding](RETRIEVAL_AND_GROUNDING.md)
