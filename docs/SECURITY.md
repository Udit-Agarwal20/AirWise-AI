# Phase 3 security boundary

- Public configuration accepts only a publishable key and an HTTPS origin or loopback HTTP for development. Service credentials are outside the application path.
- Route handlers validate credentials, origin, payload size and the cloud profile schema. They return narrow errors and apply no-store caching. The account header is an equality assertion against the freshly verified account. It is never a database owner selector.
- Both private tables enforce row ownership for reads and writes, including resulting-row checks. Explicit grants reserve public RPC execution for authenticated database roles. No SECURITY DEFINER function is used. The schema must stay outside the Data API exposure list.
- The application applies a new revision in the same transaction as routine changes. Conflict responses leave the current data intact. Idempotent replay is scoped to the current revision, account and validated profile.
- Authentication changes reset the React profile scope. Cross-tab broadcasts contain no profile or identity data. Revalidation does not silently feed a guest profile into a signed-in session when the cloud connection fails.
- Guest preferences stay in the browser until the user chooses import. Local deletion and cloud profile deletion have separately labelled confirmation dialogs.
- Phase 3 collects the Auth email and credential through Supabase. Profile fields retain the existing non-sensitive model. There are no tracking components or precise-location inputs. Production hosting must preserve HTTPS, trusted Host handling, Supabase Auth rate limits and no-store responses. Avoid request-body logging at the application, CDN and reverse proxy.
- Profile data deletion cascades to routines. Identity deletion and unfinished-draft recovery are deferred. Guest LocalStorage cannot provide an atomic compare-and-set.

The actual validation level and environment constraints are recorded in the [Phase 3 report](PHASE_3_REPORT.md). [Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Testing RLS](https://supabase.com/docs/guides/database/postgres/testing-row-level-security)
