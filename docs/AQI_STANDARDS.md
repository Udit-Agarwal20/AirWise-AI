# AQI standards

The dashboard shows **US AQI · Modeled estimate** for Open-Meteo. The provider’s `us_aqi` is the maximum of its calculated pollutant sub-indices. AirWise preserves the returned number and assigns the corresponding US category. The modeled series has neither regulatory station provenance nor an independently computed US EPA NowCast.

| Standard | Inclusive upper cutoffs and category labels |
| --- | --- |
| US AQI | 50 Good, 100 Moderate, 150 Unhealthy for sensitive groups, 200 Unhealthy, 300 Very unhealthy, above 300 Hazardous |
| European AQI | 20 Good, 40 Fair, 60 Moderate, 80 Poor, 100 Very poor, above 100 Extremely poor |
| India CPCB AQI | 50 Good, 100 Satisfactory, 200 Moderately polluted, 300 Poor, 400 Very poor, 500 Severe |

Only US AQI is emitted by the Phase 4 adapter. The other category definitions support future verified inputs. India CPCB AQI is outside the range of provisioned data. The interface uses category text and a neutral status treatment across standards. The app performs no conversion between scales and no independent composite calculation.

Sources [US EPA AirNow](https://www.airnow.gov/aqi/aqi-basics/) · [Open-Meteo AQI definitions](https://open-meteo.com/en/docs/air-quality-api) · [CPCB National AQI](https://cpcb.nic.in/upload/NAAQS_2019.pdf)
