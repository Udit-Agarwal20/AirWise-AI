# Phase 3 cloud persistence

The shared profile provider selects the LocalStorage repository in guest mode and the authenticated repository after server-confirmed sign-in. Both use the existing ProfileService and strict domain model. A loading or network error is represented explicitly and preserves the boundary between browser and cloud state.

The cloud repository sends an expected revision and operation UUID to a same-origin Route Handler. The handler validates the body and verifies the signed-in user, then calls the invoker-security RPC using only that user’s session. Read responses map stable SQL fields to the existing camel-case profile contract and validate the entire document. A profile save inserts or updates the profile and changes routines in one transaction. Stable IDs and ordering survive edits.

PostgreSQL serializes all writes for the profile owner, including the first create. Updates and deletes compare the current revision inside the transaction. Stale writes return an explicit conflict. In a dirty Settings editor, loading the latest record requires a separate decision. An identical retry after an interrupted response reuses the operation UUID. The RPC returns the existing revision for an exact replay while it is still current.

An authenticated HTTP response is private and never stored in the guest repository. On sign-out or identity change, the previous profile scope is unmounted and pending loads are invalidated. A stale browser context cannot write to the replacement account because the server checks the asserted editor identity against its verified session before invoking Postgres.
