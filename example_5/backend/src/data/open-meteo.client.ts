import { GeocodingResult } from "../types/weather";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const FORECAST_DAYS = 7;

export class OpenMeteoUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OpenMeteoUnavailableError";
  }
}

interface GeocodingApiItem {
  readonly name: string;
  readonly country: string;
  readonly admin1?: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone?: string;
}

interface GeocodingApiResponse {
  readonly results?: ReadonlyArray<GeocodingApiItem>;
}

export interface ForecastApiResponse {
  readonly current: {
    readonly temperature_2m: number;
    readonly apparent_temperature: number;
    readonly relative_humidity_2m: number;
    readonly weather_code: number;
    readonly wind_speed_10m: number;
    readonly is_day: 0 | 1;
  };
  readonly daily: {
    readonly time: ReadonlyArray<string>;
    readonly weather_code: ReadonlyArray<number>;
    readonly temperature_2m_max: ReadonlyArray<number>;
    readonly temperature_2m_min: ReadonlyArray<number>;
    readonly precipitation_probability_max: ReadonlyArray<number>;
    readonly uv_index_max: ReadonlyArray<number>;
  };
  readonly timezone?: string;
}

export const geocodeCity = async (city: string): Promise<GeocodingResult | null> => {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set("name", city);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "pt");
  url.searchParams.set("format", "json");

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new OpenMeteoUnavailableError(
      `Geocoding request failed with status ${response.status}`
    );
  }

  const data = (await response.json()) as GeocodingApiResponse;
  const first = data.results?.[0];
  if (!first) return null;

  return {
    name: first.name,
    country: first.country,
    admin1: first.admin1,
    latitude: first.latitude,
    longitude: first.longitude,
    timezone: first.timezone,
  };
};

export const fetchForecast = async (
  latitude: number,
  longitude: number
): Promise<ForecastApiResponse> => {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "weather_code",
      "wind_speed_10m",
      "is_day",
    ].join(",")
  );
  url.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "uv_index_max",
    ].join(",")
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", String(FORECAST_DAYS));
  url.searchParams.set("wind_speed_unit", "kmh");

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new OpenMeteoUnavailableError(
      `Forecast request failed with status ${response.status}`
    );
  }

  return (await response.json()) as ForecastApiResponse;
};
