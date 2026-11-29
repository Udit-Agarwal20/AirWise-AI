import { factorCatalogueSchema, type Factor } from "@/lib/impact/factors";

const report = "https://shaktifoundation.in/wp-content/uploads/2022/04/WRI-2015-India-Specific-Road-Transport-Emission-Factors.pdf";

const source = {
  version: "2015-v1.0", gas: "CO2", massUnit: "kg", boundary: "direct", geography: "IN",
  publicationYear: 2015, referenceYear: null, organization: "India GHG Program", url: report,
  methodologyUrl: report, reviewedAt: "2026-11-29",
} as const;

const vehicle = {
  distanceBasis: "vehicle-km",
  assumptions: ["Published road-use uplift column. Divide vehicle emissions by the user-supplied number of occupants, including driver."],
  limitations: ["Historical class reference. Traffic, vehicle condition and actual fuel use vary.", "Upstream and lifecycle emissions are excluded."],
} as const;

const factors = [
  { ...source, ...vehicle, id: "in-2015-petrol-hatchback-1000", label: "Petrol hatchback under 1,000 cc",
    modes: ["car", "shared"], vehicleClass: "Hatchback <1,000 cc", fuel: "Petrol", value: 0.127,
    locator: "§5.3.1, printed p. 28, row 4, uplift column" },
  { ...source, ...vehicle, id: "in-2015-diesel-sedan-2000", label: "Diesel sedan under 2,000 cc",
    modes: ["car", "shared"], vehicleClass: "Sedan <2,000 cc", fuel: "Diesel", value: 0.160,
    locator: "§5.3.1, printed p. 29, row 27, uplift column" },
  { ...source, ...vehicle, id: "in-2015-petrol-scooter-110", label: "Petrol scooter under 110 cc",
    modes: ["motorcycle"], vehicleClass: "Scooter <110 cc", fuel: "Petrol", value: 0.0368,
    locator: "§5.1.1, printed p. 24, row 1, 10% uplift column" },
  { ...source, id: "in-2015-intracity-diesel-bus", label: "Intracity diesel bus (historical average)",
    modes: ["public"], vehicleClass: "Intracity state road transport bus", fuel: "Diesel", value: 0.015161,
    distanceBasis: "passenger-km", locator: "§5.4–5.4.1, printed pp. 29–30, intracity bus summary",
    assumptions: ["State road transport data. The source allocation already reflects passenger-kilometres. No further occupancy division."],
    limitations: ["Excludes bus rapid transit, intercity bus, electric bus and rail.", "A historical average is neither a route-specific estimate nor a marginal fleet change."],
  },
] satisfies readonly (Omit<Factor, "assumptions" | "limitations"> & {
  assumptions: readonly string[]; limitations: readonly string[];
})[];

const parsed = factorCatalogueSchema.parse({ version: "in-road-2015-v1", factors });
for (const factor of parsed.factors) {
  Object.freeze(factor.modes);
  Object.freeze(factor.assumptions);
  Object.freeze(factor.limitations);
  Object.freeze(factor);
}
Object.freeze(parsed.factors);
export const impactCatalogue = Object.freeze(parsed);
