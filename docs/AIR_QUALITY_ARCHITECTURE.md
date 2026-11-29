# Phase 4 environmental data

```mermaid
flowchart LR
  S[Saved or preview catalogue city] --> H[useAirQuality]
  H --> R["GET /api/air-quality?cityId=…"]
  R --> C[Bounded process cache]
  C --> O[Open-Meteo adapter]
  O --> P[CAMS Global via Open-Meteo]
  O --> V[Provider schema and normalized snapshot]
  V --> C
  C --> F[Clock-based freshness assessment]
  F --> H
  H --> D[Dashboard and Plan]
```

The App Router endpoint validates exactly one supported city ID and resolves public coarse coordinates. The server adapter requests a fixed host with redirects disabled, a bounded response and time budget, and one retry for appropriate connection/5xx failures. It does not retry 400, 429, timeout, or invalid data. The application exposes only the normalized public contract and structured safe errors. Authentication and profile persistence continue in their existing modules.

The workspace resolves a saved city or an explicitly selected in-memory preview. Preview selection survives workspace navigation and resets on reload or account change. The browser validates the returned context, cancels obsolete requests, and renders only a response matching the current city. Visible consumers refresh at cache expiry while throttled fallbacks can be checked on demand. The profile controls and city preview never send routines, profile attributes, or an account identifier to Open-Meteo.

The responsive forecast uses a small SVG plot and a semantic expandable table. The markup preserves gaps for missing values and for missing timestamp intervals. The plot uses timestamps as the x coordinates, with an explicit assessment-time boundary and city-local ticks. Recharts documents a React 19 peer range. This single plot and table are supported without adding client dependencies. [Recharts compatibility](https://github.com/recharts/recharts/blob/main/package.json)

Phase 5 can consume the same provider-independent `EnvironmentalContext`. The Plan page shows availability and provenance type and leaves the entered routine as-is.
