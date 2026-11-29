# Environmental providers

## Open-Meteo and CAMS Global

The primary provider is the Open-Meteo Air Quality API at `https://air-quality-api.open-meteo.com/v1/air-quality`. The adapter explicitly selects `cams_global` for Indian cities. The global CAMS domain is approximately 0.4° or 45 km, native three-hourly, and updated every 12 hours according to the API model table. Open-Meteo supplies hourly output for the request period. Estimates describe a regional grid near the surface. They provide no station, indoor, or street-scale measurements.

The request uses one trusted catalogue latitude/longitude pair, `current` and `hourly` for `us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone`, `timezone=GMT`, `timeformat=unixtime`, and `forecast_days=5`. The five days begin at UTC midnight. The app displays the remaining future points. `generationtime_ms` is response processing duration and does not identify a forecast run. [Open-Meteo API reference](https://open-meteo.com/en/docs/air-quality-api) · [CAMS global dataset](https://ads.atmosphere.copernicus.eu/datasets/cams-global-atmospheric-composition-forecasts)

The first live smoke on 29 November 2026 IST returned the following request latencies and response coverage.

| City | HTTP | Total request time | Raw hourly entries | Returned grid |
| --- | --- | --- | --- | --- |
| Delhi | 200 | 0.80 s | 120 | 28.700005, 77.20001 |
| Mumbai | 200 | 1.25 s | 120 | 19.099998, 72.90001 |
| Bengaluru | 200 | 0.80 s | 120 | 13.0, 77.600006 |
| Kolkata | 200 | 0.80 s | 120 | 22.599998, 88.399994 |

Each response included `current`, `current_units`, `hourly`, `hourly_units`, coordinates and a GMT zero-offset timebase. All requested fields were present. The six concentration units were `μg/m³`, the US AQI field was `USAQI`, and the current interval was reported as 3600 seconds. The API gave no station measurement or run timestamp. The captured current time in that smoke run was 29 November at 00:30 IST.

## Access and attribution

The public endpoint is keyless for eligible non-commercial use and has no availability guarantee. Open-Meteo lists limits of 600 calls per minute, 5,000 per hour and 10,000 per day. Open-Meteo data is offered under CC BY 4.0 with attribution. The separate service terms govern free-API access, and commercial use of hosted service requires the appropriate subscription and credentials. The dashboard credits Open-Meteo and the Copernicus Atmosphere Monitoring Service, produced by ECMWF. No paid resource was created. [Open-Meteo terms](https://open-meteo.com/en/terms) · [Open-Meteo pricing](https://open-meteo.com/en/pricing)

## Measured providers evaluated

OpenAQ v3 requires a legitimate API key and may carry original-provider licensing and attribution conditions. Data.gov.in lists CPCB real-time station data. This work had no designated observed-provider credentials or verified station coverage, unit and validity guarantees for the supported cities. Future integration needs to verify station identity, recency, license and index methodology before displaying observations. [OpenAQ documentation](https://docs.openaq.org/) · [OpenAQ terms](https://docs.openaq.org/about/terms) · [CPCB dataset on Data.gov.in](https://data.gov.in/resource/real-time-air-quality-index-various-locations)
