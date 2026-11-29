# Browser guest profile import

After sign-in, AirWise reads the account profile and checks the existing browser-local profile independently. Guest data stays on this device until the user chooses a cloud write.

| State | User choices |
| --- | --- |
| Guest profile exists and cloud profile is empty | Import the browser profile, or keep it for guest use. |
| Browser and cloud profiles differ | Use the existing cloud profile, cancel and keep both, or explicitly confirm cloud replacement. |
| Copies match | Keep both, or confirm deletion of the exact browser copy. |
| Browser copy is unreadable | It stays untouched. The local recovery and deletion flow is available in guest mode. |
| Cloud call or verification fails | The browser copy is retained and the import can be retried. |

Import goes through the same validated atomic save as an ordinary cloud edit. AirWise reads the account record again and compares both its revision and the full profile before reporting a verified import. The optional browser deletion rechecks the cloud copy and the guest revision immediately before removal. Signing out keeps the local copy unless the user explicitly removed it.

The workflow does not merge conflicting records. Account data is kept out of browser-local guest storage. Unfinished onboarding drafts remain in memory, and only completed saved guest profiles can be imported.
