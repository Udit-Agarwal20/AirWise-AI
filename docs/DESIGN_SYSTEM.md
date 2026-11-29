# AirWise design system

The token definitions are in `app/atmospheric.css`. CSS color-scheme resolves the system preference, while a document-level attribute can explicitly opt into either palette. Semantic colors distinguish the ambient canvas, panel, elevated content, interactive accent, controls, descriptive copy, warning and emergency states.

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | `#EEF2ED` | `#0A1110` |
| Secondary surface | `#E5EBE4` | `#101A17` |
| Panel | `#FAFCF8` | `#15231F` |
| Elevated | `#FFFFFF` | `#1C2D26` |
| Primary copy | `#152820` | `#E8F0E9` |
| Secondary copy | `#51675C` | `#AFC2B7` |
| Focus | `#287B5B` | `#9CE6B5` |

Geist serves workspace headings and body text. Instrument Serif accompanies selected editorial phrases on landing and account screens. System monospace sets technical labels and tabular figures support comparable quantitative values. The existing local font licenses continue to apply.

Instrument panels use layered borders and restrained elevation. The hero surface uses a dark stable foreground with contours behind it. Notched accents are decorative CSS geometry. Layered cards serve actions and contextual accordions. Content and focus outlines remain outside any decorative mask.

The AQI ring uses independent categorical colors and the existing normalized US AQI category. Its six equal segments indicate category membership. They have no linear numerical or health-risk meaning. The standard, category and data type remain visible in words. Other standards get the same frame without a US category highlight. Emergency panels use a distinct high-visibility warning treatment and render before optional guidance.

[AirNow category reference](https://www.airnow.gov/aqi/aqi-basics/) · [EPA criteria pollutants](https://www.epa.gov/criteria-air-pollutants) · [EPA particulate matter definitions](https://www.epa.gov/pm-pollution/particulate-matter-pm-basics)
