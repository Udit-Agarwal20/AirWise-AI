# Phase 10 release report

## Release scope and baseline

AirWise AI is prepared for a guest-first release. The supported workflow includes local profile setup, outdoor estimates and forecast context, daily planning, household guidance, Sustainable Choices, Impact, the rule-based Assistant and the isolated synthetic demo. Public account mode and external Gemini processing remain disabled for this release.

The three source specifications were verified by SHA-256 before and after preparation. The workspace has its own authorized Git repository on `main`. The enclosing repository is outside the release workflow. Dependency versions and integrity hashes were preserved. The manifest and matching lockfile root metadata restrict automatic hosting selection to the supported Node 22 or 24 lines, with Vercel selecting 24. Gitleaks v8.30.1 inspected the exact candidate contents without reporting credentials. The filename and text scans found no sensitive paths. The existing image with unverified provenance was replaced by original seeded geometry rendered to WebP. See [third-party provenance and notices](THIRD_PARTY_NOTICES.md).

## Baseline and regression

A lockfile install, lint, typecheck, all 245 Vitest tests, and 24 Chromium tests passed. The original Phase 10 baseline encountered a transient duplicate hidden label during the mocked Gemini browser test. The test was scoped to the visible developer form and now asserts there is exactly one active token field. All original provider, authorization, quota, malformed response and successful grounded output assertions remain. The corrected suite and the one disposable authenticated browser journey passed. Database migration verification, schema lint and pgTAP passed. See [production verification](PRODUCTION_VERIFICATION.md) for the environment, provider smoke, mobile coverage and precise CO₂ example.

The GitHub Actions workflow uses a read-only repository token and pinned Actions on Node 24. Its steps use the lockfile. The first release commit passed hosted CI. Its public GitHub tree and rendered README matched the reviewed workspace.

## Eligibility and scientific limits

The owner confirmed an educational, personal, non-commercial release without ads, subscriptions, promotion or monetization. This fits the stated free-tier use cases, subject to service capacity and the current terms. Attribution remains visible for Open-Meteo, CAMS and ECMWF. The data license does not grant rights beyond the free hosted service terms. [Open-Meteo terms](https://open-meteo.com/en/terms) · [Vercel Hobby terms](https://vercel.com/legal/terms#4-hobby-plan)

The official PromptWars Virtual FAQ and build section require Google Antigravity. The project was built with Codex. Eligibility remains pending organizer clarification for the exact round. The public app is rule-based. The optional Gemini adapter passed mocked transport tests and has no verified live result. [PromptWars Virtual](https://promptwars.in/promptwarsVirtual.html) · [Gemini API terms](https://aistudio.google.com/docs/terms)

## Release tracking

| Item | Status |
| --- | --- |
| Git root | Independent AirWise AI workspace repo on `main` |
| Expected GitHub owner and repo | [Udit-Agarwal20/AirWise-AI](https://github.com/Udit-Agarwal20/AirWise-AI), public, owner verified |
| Release URL and exact source revision | [Verified initial release commit](https://github.com/Udit-Agarwal20/AirWise-AI/commit/e0df54e729bed209c3e74742b5ca273259084eee) · [Current release branch](https://github.com/Udit-Agarwal20/AirWise-AI/tree/main) |
| Hosted CI | [Initial release run passed](https://github.com/Udit-Agarwal20/AirWise-AI/actions/runs/46250381880) · [Latest main runs](https://github.com/Udit-Agarwal20/AirWise-AI/actions/workflows/ci.yml?query=branch%3Amain) |
| Vercel authentication | CLI rejected the stored token and then reported logged out. Owner sign-in required. |
| Preview and production | Pending authenticated Hobby scope, preview verification and separate production approval |
| Screenshots | [Five reviewed local screenshots](screenshots/README.md) and ignored local production evidence. Hosted captures pending. |
| Submission | [Overview and package checklist](../submission/PROJECT_OVERVIEW.md) drafted. Live links and event eligibility pending. |

Read the [release checklist](RELEASE_CHECKLIST.md), [deployment sequence](DEPLOYMENT_GUIDE.md), [security review](SECURITY_REVIEW.md) and [rollback procedure](RELEASE_ROLLBACK.md) together. The [known limitations](KNOWN_LIMITATIONS.md) include shared provider quotas across hosting instances and local browser-state boundaries.
