# Plan persistence

Guest plans are stored in this browser under `airwise-ai:guest-plans`, in a separate version 1 envelope with up to seven validated plan versions. Creating a plan sends the relevant guest city, routine, role and preferences to the same-origin AirWise server for the duration of the request. The environmental provider receives only city catalogue parameters. A local update rereads the latest stored record before writing. Storage events synchronize tabs. Simultaneous localStorage updates can still race. Failed storage writes display an error.

The browser record contains the saved-activity snapshots and action states. Users can clear plan history through the Plan page or remove it with the guest profile. Corrupt history stays intact until explicit cleanup. Avoid adding sensitive details to routine labels and constraints. Clearing site data also removes stored history.

Authenticated plans live in account-isolated React state for the current tab session. Refresh, sign-out, account switching and profile deletion clear this state. Account profiles remain cloud-backed. No plan tables, RPCs or cloud history were introduced. Account mode shows this limitation before generation.

Actions progress from suggested to accepted, skipped or explicitly completed. Undo returns an action to suggested. Repeated writes of the same state are idempotent. Regeneration carries states for compatible city, date, version, original activity and rule. Previous tracked actions that do not carry over remain visible in bounded history for the same day and city. Review flags cover profile revision, city, day rollover, rules and material evidence changes. Changes in a numeric AQI within the same category usually leave decisions valid.
