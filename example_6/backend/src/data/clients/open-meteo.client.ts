import type { Location } from "../../types/weather";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const REVERSE_GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/reverse";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const FORECAST_DAYS = 7;

const CURRENT_FIELDS = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "precipitation_probability",
  "wind_speed_10m",
  "uv_index",
  "weather_code",
  "is_day",
].join(",");

const DAILY_FIELDS = [
  "temperature_2m_max",
  "temperature_2m_min",
  "weather_code",
  "precipitation_probability_max",
  "uv_index_max",
  "wind_speed_10m_max",
].join(",");

interface GeocodingApiResult {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

interface GeocodingApiResponse {
  results?: GeocodingApiResult[];
}

export interface ForecastApiResponse {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    precipitation_probability: number;
    wind_speed_10m: number;
    uv_index: number;
    weather_code: number;
    is_day: number;
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
    precipitation_probability_max: number[];
    uv_index_max: number[];
    wind_speed_10m_max: number[];
  };
}

export class OpenMeteoError extends Error {
  readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "OpenMeteoError";
    this.cause = cause;
  }
}

export const findCityCoordinates = async (city: string): Promise<Location | null> => {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set("name", city);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const response = await safeFetch(url, "geocoding");
  const payload = (await response.json()) as GeocodingApiResponse;
  const match = payload.results?.[0];
  if (!match) return null;
  return {
    name: match.name,
    country: match.country,
    admin1: match.admin1,
    latitude: match.latitude,
    longitude: match.longitude,
    timezone: match.timezone,
  };
};

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const reverseGeocode = async (coordinates: Coordinates): Promise<Location | null> => {
  const url = new URL(REVERSE_GEOCODING_URL);
  url.searchParams.set("latitude", String(coordinates.latitude));
  url.searchParams.set("longitude", String(coordinates.longitude));
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const response = await safeFetch(url, "reverse-geocoding");
  const payload = (await response.json()) as GeocodingApiResponse;
  const match = payload.results?.[0];
  if (!match) return null;
  return {
    name: match.name,
    country: match.country,
    admin1: match.admin1,
    latitude: match.latitude,
    longitude: match.longitude,
    timezone: match.timezone,
  };
};

export const fetchForecast = async (location: Location): Promise<ForecastApiResponse> => {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", String(location.latitude));
  url.searchParams.set("longitude", String(location.longitude));
  url.searchParams.set("timezone", location.timezone);
  url.searchParams.set("forecast_days", String(FORECAST_DAYS));
  url.searchParams.set("current", CURRENT_FIELDS);
  url.searchParams.set("daily", DAILY_FIELDS);
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("temperature_unit", "celsius");

  const response = await safeFetch(url, "forecast");
  return (await response.json()) as ForecastApiResponse;
};

const safeFetch = async (url: URL, scope: string): Promise<Response> => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new OpenMeteoError(`Open-Meteo ${scope} responded with HTTP ${response.status}`);
    }
    return response;
  } catch (error) {
    if (error instanceof OpenMeteoError) throw error;
    throw new OpenMeteoError(`Failed to reach Open-Meteo ${scope} API`, error);
  }
};
