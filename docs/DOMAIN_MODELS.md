# Phase 2 domain models

The Zod schemas in `lib/profile/model.ts` define the persisted contract and infer the TypeScript types. They reject unknown object keys, including extra private fields. The profile editor uses strings for unfinished numeric input and validates the complete profile before writing.

| Model | Fields and rules |
| --- | --- |
| Location | City ID must exist in the bundled catalogue. Time zone defaults to the city’s `Asia/Kolkata` value. The user can supply a named IANA zone or `UTC`. |
| Lifestyle | Optional general role and a deduplicated list of activity categories. |
| Routine | Up to 50 activities. Each has a UUID, 1–60 character label, category, 24-hour `HH:mm` local start, 1–1,440 whole-minute duration, one or more distinct weekdays, indoor/outdoor setting, fixed/flexible schedule and an optional constraint up to 160 characters. |
| Transportation | Optional mode, including mixed, work from home and no commute. A commuting mode can include 0–500 km **one way** with at most two decimal places, 0–7 whole days per week, alternatives availability and flexibility. Zero and unknown are distinct. Scientific notation, non-finite values and commute details for non-travelling modes are rejected by the input or persistence validators. |
| Household | Optional housing, cooking, purifier availability, ventilation, preferred effort and activity flexibility. Options distinguish unspecified, unsure and not applicable. |
| Budget | Optional discrete preference for free, low-cost, moderate or flexible options. This supports future prioritization. Essential safety guidance remains independent of budget. |

A routine day means the day the activity starts. An activity may end after midnight, including across Sunday into Monday. Overlap warnings compare recurring weekly intervals and leave the entered slots intact. Exactly adjacent slots are allowed. The model uses wall-clock minutes. It does not expand weekly time-zone rules into dated instants yet.

## City catalogue and attribution

The catalogue covers 17 supported Indian cities. GeoNames populated-place IDs, coordinates and time zones came from the India extract dated 2026-11-28. Coordinates are rounded to two decimal places. Display names and region labels use common English spellings. The local search accepts city names, region names and selected common aliases. The coordinates identify cities at coarse precision and the app performs no location lookups. [GeoNames data and attribution](https://www.geonames.org/export/) · [India extract](https://download.geonames.org/export/dump/IN.zip) · [GeoNames export schema](https://download.geonames.org/export/dump/readme.txt)

| City | GeoNames ID | Latitude | Longitude |
| --- | --- | ---: | ---: |
| Ahmedabad | 1279233 | 23.03 | 72.59 |
| Bengaluru | 1277333 | 12.97 | 77.59 |
| Chandigarh | 1274746 | 30.74 | 76.79 |
| Chennai | 1264527 | 13.09 | 80.28 |
| Delhi | 1273294 | 28.65 | 77.23 |
| Faridabad | 1271951 | 28.41 | 77.31 |
| Ghaziabad | 1271308 | 28.67 | 77.44 |
| Gurugram | 1270642 | 28.46 | 77.03 |
| Hyderabad | 1269843 | 17.38 | 78.46 |
| Jaipur | 1269515 | 26.92 | 75.79 |
| Kanpur | 1267995 | 26.47 | 80.35 |
| Kolkata | 1275004 | 22.56 | 88.36 |
| Lucknow | 1264733 | 26.84 | 80.92 |
| Mumbai | 1275339 | 19.07 | 72.88 |
| Noida | 7279746 | 28.58 | 77.33 |
| Patna | 1260086 | 25.59 | 85.14 |
| Pune | 1259229 | 18.52 | 73.86 |

All 17 source records use `Asia/Kolkata`. GeoNames data is attributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
