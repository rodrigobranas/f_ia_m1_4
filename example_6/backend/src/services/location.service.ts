import { reverseGeocode, OpenMeteoError, type Coordinates } from "../data/clients/open-meteo.client";
import type { Location } from "../types/weather";
import { CityNotFoundError, WeatherProviderError } from "./errors";

export interface LocationServiceDeps {
  reverse: (coordinates: Coordinates) => Promise<Location | null>;
}

const defaultDeps: LocationServiceDeps = {
  reverse: reverseGeocode,
};

export const reverseLookup = async (
  coordinates: Coordinates,
  deps: LocationServiceDeps = defaultDeps,
): Promise<Location> => {
  try {
    const location = await deps.reverse(coordinates);
    if (!location) throw new CityNotFoundError("nearby");
    return location;
  } catch (error) {
    if (error instanceof CityNotFoundError) throw error;
    if (error instanceof OpenMeteoError) {
      throw new WeatherProviderError("Failed to reverse geocode coordinates", error);
    }
    throw error;
  }
};
