import type { WeatherError, WeatherErrorCode, WeatherResponse } from "../types";

const DEFAULT_BASE_URL = "http://localhost:3000";

const baseUrl = (): string => {
  const fromEnv = import.meta.env.VITE_API_BASE_URL;
  return typeof fromEnv === "string" && fromEnv.length > 0 ? fromEnv : DEFAULT_BASE_URL;
};

interface ApiErrorPayload {
  error?: WeatherErrorCode;
  message?: string;
}

const messageFor = (code: WeatherErrorCode, fallback?: string): string => {
  switch (code) {
    case "INVALID_CITY":
      return fallback ?? "Please enter a valid city name.";
    case "CITY_NOT_FOUND":
      return fallback ?? "We couldn't find that city. Try another one.";
    case "WEATHER_PROVIDER_FAILURE":
      return fallback ?? "Weather service is unavailable right now. Please try again later.";
    case "NETWORK_ERROR":
      return fallback ?? "Network error. Check your connection and try again.";
    default:
      return fallback ?? "Something went wrong while fetching the weather.";
  }
};

const toError = (code: WeatherErrorCode, fallback?: string): WeatherError => ({
  code,
  message: messageFor(code, fallback),
});

export const fetchWeather = async (city: string, signal?: AbortSignal): Promise<WeatherResponse> => {
  const url = new URL("/weather", baseUrl());
  url.searchParams.set("city", city);

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toError("NETWORK_ERROR");
  }

  if (response.ok) {
    return (await response.json()) as WeatherResponse;
  }

  const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload;
  switch (response.status) {
    case 400:
      throw toError("INVALID_CITY", payload.message);
    case 404:
      throw toError("CITY_NOT_FOUND", payload.message);
    case 502:
      throw toError("WEATHER_PROVIDER_FAILURE", payload.message);
    default:
      throw toError("UNKNOWN", payload.message);
  }
};
