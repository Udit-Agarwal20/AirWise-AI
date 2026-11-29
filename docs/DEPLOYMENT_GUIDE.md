# Guest release deployment

## 1. Release source

Verify the workspace with `pwd`, `git rev-parse --show-toplevel` and `git status --short -- .`. The AirWise AI workspace must be the Git root. Preserve any enclosing repository. Dry-run staging with `git add -n -- .`, verify ignore behavior and use a redacted secret scan over the candidate files. Compare the three original specification checksums and check that the project is on `main`.

Verify the authenticated GitHub account, destination owner, name and visibility. Check that the owner does not already have a repository at that name. Stage and commit only the reviewed release files after authorization. Verify the staged list and scan before pushing to the approved remote. Verify the GitHub default branch, commit and file inventory and inspect the README and hosted CI result.

## 2. Vercel preview

Use the Vercel Next.js preset at the reviewed project root. Set Node.js 24.x, `npm ci` and `npm run build`. Use the default Next.js output. The manifest accepts Node 22.13+ on the 22 line and Node 24. Vercel resolves the newest supported matching major, so the manifest excludes Node 26 and the deployed build should report Node 24. [Vercel Node.js version resolution](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) The app relies on dynamic Route Handlers for air-quality, planning, impact and optional account/provider endpoints. Keep the feature flags and environment the same for preview and production. [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)

Use the exact approved commit for the preview. Verify Vercel login, the target scope, the project name and Hobby status before creating or linking a project. To preserve the preview-first release boundary, use a CLI-linked project or verify automatic production deployment settings before connecting a Git integration. The first CLI deployment uses the preview target. Only use an authenticated, approved project.

```env
AIRWISE_GEMINI_ENABLED=false
```

Leave `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GEMINI_MODEL`, `GEMINI_API_KEY` and `AIRWISE_GEMINI_DEMO_TOKEN` unset in both scopes. Ensure inherited environment groups are not supplying them. Review build configuration since Next.js inlines public environment variables at build time.

The owner described a personal educational demo with no ads, subscriptions, commercial promotion or monetization. That declared use fits the ordinary free-access categories described by the two providers. Hosted behavior remains subject to their terms and limits. Open-Meteo's shared egress can hit quota independently of the per-instance application cache. Keep all paid features disabled. [Vercel terms](https://vercel.com/legal/terms) · [Open-Meteo terms](https://open-meteo.com/en/terms)

## 3. Verify and promote

Follow [production verification](PRODUCTION_VERIFICATION.md) on the preview. Capture the revision, build result and security headers. Test from an unauthenticated reviewer browser and record protection settings. Obtain separate production approval after verification. Promote the verified deployment or deploy exactly the same approved revision with the same effective guest configuration. Repeat essential smoke checks and record the resulting public URL. [Vercel promote](https://vercel.com/docs/cli/promote)

Process-local cache, per-city request deduplication and endpoint rate budgets are instance-specific, so they are not global serverless limits. Keep optional integrations disabled in the first release. See the [release and rollback procedure](RELEASE_ROLLBACK.md) and [known limitations](KNOWN_LIMITATIONS.md).
