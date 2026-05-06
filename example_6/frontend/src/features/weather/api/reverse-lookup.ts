import type { Location } from "../types";

const DEFAULT_BASE_URL = "http://localhost:3000";

const baseUrl = (): string => {
  const fromEnv = import.meta.env.VITE_API_BASE_URL;
  return typeof fromEnv === "string" && fromEnv.length > 0 ? fromEnv : DEFAULT_BASE_URL;
};

interface Coordinates {
  latitude: number;
  longitude: number;
}

export const fetchReverseLookup = async (
  coordinates: Coordinates,
  signal?: AbortSignal,
): Promise<Location | null> => {
  const url = new URL("/locations/reverse", baseUrl());
  url.searchParams.set("latitude", String(coordinates.latitude));
  url.searchParams.set("longitude", String(coordinates.longitude));

  const response = await fetch(url, { signal });
  if (!response.ok) return null;
  return (await response.json()) as Location;
};
