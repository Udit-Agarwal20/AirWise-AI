# Known limitations

- Supported cities use regional modeled outdoor CAMS Global conditions. US AQI is the provider standard. Local monitoring and official advisories can differ. There is no precise safe-hour or indoor inference.
- Open-Meteo free access is limited to eligible non-commercial uses and can rate-limit shared hosting IPs. Process-local deduplication and throttling reset and are independent across instances. [Open-Meteo terms](https://open-meteo.com/en/terms)
- Account configuration remains optional. Account plans, action progress and indoor checklists last for the tab session, while browser guest equivalents use local storage. Assessment, comparisons, impact and conversation are tab-scoped. Onboarding has no draft recovery across reload. Guest cross-tab writes are not atomic.
- Cloud profile deletion leaves the Supabase Auth identity. An account release needs an appropriate identity-deletion path or an operational request process supported by the applicable policy.
- The one-click sample workspace uses a synthetic profile and discards demo activity on exit or reload. The live outdoor result can vary or fail. Test captures with numerical fixtures are labeled in their filenames.
- Impact values are hypothetical allocations from historical 2015 source factors and the separate outdoor proxy. Unsupported modes have no numerical estimate.
- Public Assistant runs locally. Private Gemini availability has been tested with a mocked provider transport. Live Gemini verification awaits an authorized key and eligible private adult developer environment.

The initial hosted scope is guest-only. Confirm hosted provider terms, evaluator access and physical-device mobile behavior through the [deployment verification guide](DEPLOYMENT_GUIDE.md#3-verify-and-promote). Competition eligibility is separate from application functionality.
