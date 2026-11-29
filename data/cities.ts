// GeoNames India extract, 2026-11-28. Coordinates rounded to two decimal places.
const cityRows = [
  ["ahmedabad", "Ahmedabad", "Gujarat", 23.03, 72.59, 1279233],
  ["bengaluru", "Bengaluru", "Karnataka", 12.97, 77.59, 1277333],
  ["chandigarh", "Chandigarh", "Chandigarh", 30.74, 76.79, 1274746],
  ["chennai", "Chennai", "Tamil Nadu", 13.09, 80.28, 1264527],
  ["delhi", "Delhi", "National Capital Territory of Delhi", 28.65, 77.23, 1273294],
  ["faridabad", "Faridabad", "Haryana", 28.41, 77.31, 1271951],
  ["ghaziabad", "Ghaziabad", "Uttar Pradesh", 28.67, 77.44, 1271308],
  ["gurugram", "Gurugram", "Haryana", 28.46, 77.03, 1270642],
  ["hyderabad", "Hyderabad", "Telangana", 17.38, 78.46, 1269843],
  ["jaipur", "Jaipur", "Rajasthan", 26.92, 75.79, 1269515],
  ["kanpur", "Kanpur", "Uttar Pradesh", 26.47, 80.35, 1267995],
  ["kolkata", "Kolkata", "West Bengal", 22.56, 88.36, 1275004],
  ["lucknow", "Lucknow", "Uttar Pradesh", 26.84, 80.92, 1264733],
  ["mumbai", "Mumbai", "Maharashtra", 19.07, 72.88, 1275339],
  ["noida", "Noida", "Uttar Pradesh", 28.58, 77.33, 7279746],
  ["patna", "Patna", "Bihar", 25.59, 85.14, 1260086],
  ["pune", "Pune", "Maharashtra", 18.52, 73.86, 1259229],
] as const;

export type CityId = (typeof cityRows)[number][0];

export interface City {
  id: CityId;
  name: string;
  region: string;
  country: "India";
  latitude: number;
  longitude: number;
  timeZone: "Asia/Kolkata";
  geoNamesId: number;
}

export const defaultTimeZone = "Asia/Kolkata";

export const cities: readonly City[] = cityRows.map(([id, name, region, latitude, longitude, geoNamesId]) => ({
  id, name, region, country: "India", latitude, longitude, geoNamesId, timeZone: defaultTimeZone,
}));

export function findCity(id: string | undefined) {
  return cities.find((city) => city.id === id);
}
