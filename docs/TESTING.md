# Testing

Use Node.js 24. Install dependencies with `npm ci` and provision Chromium with `npx playwright install chromium`.

```sh
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

Vitest covers the deterministic engines, contracts, repositories, components and the 54-case Assistant evaluation. The guest Chromium suite builds the app and serves it on loopback. It tests onboarding, profiles, demo isolation, environmental freshness, keyboard chart inspection, planning, emergency guidance, transport, the exact Impact scenario, grounded responses and responsive navigation. Environmental cases use controlled fixtures. Axe checks complement keyboard and visual checks.

Run `npm run test:e2e:ai` for the isolated loopback Gemini suite. Its transport intercepts Gemini requests and uses disposable synthetic credentials. It covers the actual SDK adapter, authorization, quota, rejection and accepted structured responses.

For account tests, start a disposable Supabase stack and export only its loopback URL and publishable key. Run `npm run test:e2e:cloud`. The suite uses local Mailpit and generates disposable sign-in credentials. Browser traces are disabled for the account suite. [Local account setup](AUTHENTICATION.md)

```sh
supabase migration up
supabase db lint --schema airwise,public --fail-on warning
supabase test db
```

For a live provider smoke, start the production app with network access and select a supported city in the Dashboard. Verify the source, freshness, units and chart range. Live checks are separate from ordinary CI. Screenshot output goes under the ignored `artifacts/` directory.
