# Guest profile architecture

`app/layout.tsx` mounts one client profile provider across public and workspace routes. Route metadata and static content continue to render through the Next.js App Router. The provider starts in a deterministic loading state and reads browser storage in an effect after hydration. The same profile record supplies the dashboard, navigation, settings and route summaries. A valid stored record is the completion signal.

```text
Onboarding / Settings / Workspace projections
                 |
           ProfileProvider
                 |
            ProfileService
                 |
         ProfileRepository
                 |
       LocalProfileRepository
```

## Repository contract

- `getProfile()` returns a revisioned profile or `null`.
- `saveProfile(profile, expectedRevision)` validates at the write boundary, checks the prior revision, persists and returns the new record.
- `deleteProfile(expected)` removes the profile after the caller requests explicit confirmation. A separate recovery path handles unreadable data.
- `subscribe(onChange)` notifies the provider about external storage changes. An authenticated repository can implement these operations later.

The key is `airwise-ai:guest-profile`. The version 1 JSON envelope is `{ version: 1, revision, profile }`. The adapter checks a lightweight version schema first, then validates the full envelope. Add explicit, tested migration steps at decode time when a second format exists. Corrupt content or an unsupported version remains untouched until explicit deletion. There is no memory-only success path.

## Drafts, conflicts and errors

Onboarding and Settings keep edit sessions separate from the saved profile. Back and review links preserve entered values. Routine examples open as editable suggestions, and each activity is added to the draft when its editor is confirmed. Switching away from a travel mode hides its fields and keeps them in the draft until the profile is saved. Settings provides save/cancel and the updated record propagates immediately.

Revisions catch stale writes and deletes. Storage events refresh clean views. An open dirty editor retains its draft and lets the user choose whether to replace it with the latest saved profile. LocalStorage has no cross-tab transaction or atomic compare-and-set. A simultaneous write between the revision read and write can still race. Settings prompts before app-shell navigation, and dirty drafts request a browser unload warning. Drafts have no recovery across reloads. Browser-native back/forward behavior can bypass app-link confirmation.

## Privacy

Phase 2 stores optional general preferences and the selected city ID in this browser origin. It does not request names, an exact address, a diagnosis, a sensitivity flag or location permission. The routine editor reminds users to leave private information out of free text. Deleting the profile removes the single namespaced record and leaves unrelated site storage alone. Clearing browser site data also removes the profile. This storage is readable by code on the same origin and by people with access to that browser profile. Sensitive information is out of scope.

No profile is serialized into server markup, sent to a server, or logged by the app. Phase 2 has no environment variable requirement or external runtime provider.
