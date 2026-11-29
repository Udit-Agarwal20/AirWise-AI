# Production performance review

Measured cold Chromium contexts against a loopback `next start` on the development Mac with Node 24.15.0. The 390 × 844 emulated mobile viewport used an unthrottled local connection. Each route reports the median of five navigations, with an 800 ms resource-observation window after fonts were ready. JS and font bytes are encoded resource body sizes reported by Resource Timing. TTFB and DOM timing are relative to navigation start. Cumulative layout shift and long tasks are observed within the same window. This is a local comparison, without a Lighthouse score or field Core Web Vitals. Prefetch and optional account configuration can affect small timing and request differences.

| Route | TTFB ms before → after | DOM ready ms before → after | JS bytes before → after | Font bytes before → after |
| --- | ---: | ---: | ---: | ---: |
| Landing | 2 → 3 | 19 → 16 | 246,500 → 250,152 | 161,732 → 90,520 |
| Dashboard | 2 → 4 | 15 → 18 | 268,377 → 272,200 | 161,732 → 90,520 |
| Assistant | 6 → 14 | 25 → 41 | 271,628 → 276,378 | 161,732 → 90,520 |
| Impact | 2 → 3 | 12 → 17 | 274,007 → 277,996 | 161,732 → 90,520 |

Layout shift and long tasks each had a zero median for these runs. The font reduction was 71,212 bytes per route. The new surface adds about 3.7–4.8 kB of route JavaScript. No route latency improvement is claimed. The baseline browser initialized optional account discovery and the final guest build omitted it, so local timing and request counts are not directly attributable to the changes.

The baseline loaded a separate Geist Mono face for auxiliary time and metadata labels. Using system monospace for those labels removes that transfer and keeps Geist Sans and Instrument Serif on their existing roles. The shared artwork is a roughly 28 KiB WebP. The sample planner engine is imported on demand. Personal workspace routes retain one shared environment hook and the server deduplicates in-flight requests per city. No environmental request starts before a city is selected.

The real Delhi request using the production UI returned HTTP 200 in 843 ms including the selection interaction and local network. An immediate request returned the same snapshot labeled as cache in 42 ms. The retained backend deadline and error states are exercised separately by fixtures.

Process-local cache and rate controls are instance-specific. A cold serverless worker or multiple regions can increase upstream calls. This audit does not establish cross-region performance or sustained volume limits.
