"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { findCity, type City, type CityId } from "@/data/cities";
import { useAirQuality } from "@/hooks/use-air-quality";
import { useProfile } from "@/components/profile/profile-provider";

const LocationContext = createContext<{
  city: City | undefined;
  saved: boolean;
  air: ReturnType<typeof useAirQuality>;
  select: (id: CityId | undefined) => void;
} | null>(null);

export function AirLocationProvider({ children }: { children: ReactNode }) {
  const { city: profileCity, state } = useProfile();
  const [preview, select] = useState<CityId>();
  const city = state.status === "loading" ? undefined : findCity(preview) ?? profileCity;
  const air = useAirQuality(city?.id);
  return <LocationContext.Provider value={{ city, saved: !!profileCity && city?.id === profileCity.id, select, air }}>{children}</LocationContext.Provider>;
}

export function useAirLocation() {
  const location = useContext(LocationContext);
  if (!location) throw new Error("AirLocationProvider is required");
  return location;
}
