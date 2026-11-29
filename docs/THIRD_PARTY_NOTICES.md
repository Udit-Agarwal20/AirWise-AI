# Third-party sources and notices

AirWise AI currently has no project-wide license declaration. Apache-2.0 is an option for original project code after contributor and asset rights are confirmed. It includes an explicit patent grant. Retain third-party notices and treat images, bundled fonts, data and external evidence according to their own terms.

| Material | Provenance and handling |
| --- | --- |
| Outdoor estimates | Open-Meteo normalizes the Copernicus Atmosphere Monitoring Service global model produced by ECMWF. The dashboard identifies the provider, model grid, timestamps and data type. The data attribution terms and eligibility for the hosted free service are separate requirements. [Provider terms](https://open-meteo.com/en/terms) · [Air Quality API](https://open-meteo.com/en/docs/air-quality-api) |
| City catalogue | Seventeen Indian records adapted from GeoNames. Display names are normalized and coordinates rounded. [Catalogue and attribution](DOMAIN_MODELS.md) |
| Road factors | Four historical CO₂ values and source references from the 2015 India GHG Program report. Reports, figures and tables are linked from the catalogue. No copy of the paper is included. [Scope and rights](EMISSION_FACTOR_CATALOGUE.md) |
| Health and method sources | Guidance is paraphrased and linked to the original organizations. The evidence library does not package their publications. [Evidence catalogue](EVIDENCE_CATALOGUE.md) |
| Fonts | Geist and Instrument Serif ship under the SIL Open Font License. [Geist notice](licenses/Geist-OFL.txt) · [Instrument Serif notice](licenses/Instrument-Serif-OFL.txt) |
| Software | Direct runtime dependencies include MIT, Apache-2.0, ISC and OFL components. The lockfile records versions and license metadata. The usual source release excludes installed packages. The built runtime has additional transitive components with their own notices, including image processing binaries, so check redistributed build archives separately. |
| Decorative cityscape | The replacement `public/airwise-atmosphere.webp` is original artwork rendered for AirWise AI from seeded geometry and numeric noise. No external image, dataset, stock art or model was used. Generate it with Pillow 12.3.0 using `python3 scripts/generate-atmosphere.py`. The project owner authorized this original replacement for public use in the release. No third-party image terms apply to this asset. |

The gallery uses synthetic local browser captures. Captions identify modeled fixture examples and hypothetical results. It contains no personal profile or credential.
