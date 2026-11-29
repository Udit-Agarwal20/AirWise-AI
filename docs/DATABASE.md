# AirWise AI database

The `airwise` schema is private to Postgres. Supabase exposes the `public` schema, which contains three invoker-security profile RPCs.

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : owns
  CITIES ||--o{ PROFILES : selects
  PROFILES ||--o{ ROUTINE_SLOTS : contains
  CITIES {
    text id PK
    text region
    numeric latitude
    numeric longitude
    text time_zone
    integer geonames_id UK
  }
  PROFILES {
    uuid owner_id PK,FK
    uuid revision
    text city_id FK
    text time_zone
    boolean onboarding_completed
    timestamptz created_at
    timestamptz updated_at
  }
  ROUTINE_SLOTS {
    uuid owner_id PK,FK
    uuid id PK
    smallint position
    time start_time
    smallint duration_minutes
    text[] days
  }
```

## Migration order

1. `20261128132039_airwise_profiles.sql` creates the schema, tables, constraints, grants, policies, and RPCs.
2. `20261128132211_airwise_reference_cities.sql` inserts all 17 verified cities from the bundled catalogue. Applying the migrations also provisions the reference data, so a separate reset-only seed is unnecessary. [Catalogue provenance](DOMAIN_MODELS.md)

A profile is keyed by the account UUID. Routine IDs are stable within the owner, with an owner-prefix primary key and a deferred per-owner position constraint. The owner FK and child FK cascade. The city FK is indexed. Stable searchable fields are relational, and JSONB is reserved for bounded household options. Checks cover city and time-zone validity, supported values, commute distance and frequency, optional-field applicability, duration, day uniqueness and ordering. Routine time and duration preserve overnight schedules. PostgreSQL and JavaScript can have differing IANA timezone releases.

## Access matrix

| Actor | Reference cities | Profiles and routines | Public RPCs |
| --- | --- | --- | --- |
| Anonymous | Guest app uses its bundled catalogue | No grants | No execute |
| Authenticated account | Read only | Own rows under RLS, via the private-schema RPC path | Read, save and delete own profile |
| Other authenticated account | Read only | Rows outside its owner ID are excluded | Can operate on its own records |
| Migration administrator | Maintain reference data | Schema administration | Outside the application user path |

RLS uses `(select auth.uid())` for both existing and resulting rows. Owner ID and routine identity have no column-level update grant. The API exposure list must stay limited to `public`; this keeps direct REST DML from bypassing revision checks on the internal tables. Each RPC derives ownership from the caller’s verified token context.

## SQL interface and types

`airwise_get_profile()` returns a coherent revisioned document. `airwise_save_profile(expected, operation, profile)` validates structure, checks the revision under a transaction-scoped lock, updates the profile and upserts/deletes routine items atomically. `airwise_delete_profile(expected)` performs an owner-scoped conditional delete. Errors with SQLSTATE `PT409` are revision conflicts.

The public RPC interface is maintained in `lib/account/database.types.ts`. On contract changes, compare it with the local public schema type output and update the Zod contract and tests together. The TypeScript declarations describe the RPC transport, and Zod validates each received profile before use.
