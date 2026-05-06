import {
  fetchForecast,
  findCityCoordinates,
  OpenMeteoError,
  type ForecastApiResponse,
} from "../data/clients/open-meteo.client";
import type {
  CurrentWeather,
  DailyForecastEntry,
  Location,
  WeatherResponse,
} from "../types/weather";
import { CityNotFoundError, WeatherProviderError } from "./errors";

export interface WeatherServiceDeps {
  geocode: (city: string) => Promise<Location | null>;
  forecast: (location: Location) => Promise<ForecastApiResponse>;
}

const defaultDeps: WeatherServiceDeps = {
  geocode: findCityCoordinates,
  forecast: fetchForecast,
};

export const getWeatherForCity = async (
  city: string,
  deps: WeatherServiceDeps = defaultDeps,
): Promise<WeatherResponse> => {
  const trimmed = city.trim();
  if (!trimmed) throw new CityNotFoundError(city);

  const location = await loadLocation(trimmed, deps);
  const forecast = await loadForecast(location, deps);
  return {
    location,
    current: mapCurrent(forecast),
    daily: mapDaily(forecast),
  };
};

const loadLocation = async (city: string, deps: WeatherServiceDeps): Promise<Location> => {
  try {
    const location = await deps.geocode(city);
    if (!location) throw new CityNotFoundError(city);
    return location;
  } catch (error) {
    if (error instanceof CityNotFoundError) throw error;
    if (error instanceof OpenMeteoError) {
      throw new WeatherProviderError("Failed to geocode city", error);
    }
    throw error;
  }
};

const loadForecast = async (
  location: Location,
  deps: WeatherServiceDeps,
): Promise<ForecastApiResponse> => {
  try {
    return await deps.forecast(location);
  } catch (error) {
    if (error instanceof OpenMeteoError) {
      throw new WeatherProviderError("Failed to fetch forecast", error);
    }
    throw error;
  }
};

const mapCurrent = (forecast: ForecastApiResponse): CurrentWeather => ({
  temperature: forecast.current.temperature_2m,
  apparentTemperature: forecast.current.apparent_temperature,
  humidity: forecast.current.relative_humidity_2m,
  precipitationProbability: forecast.current.precipitation_probability,
  windSpeed: forecast.current.wind_speed_10m,
  uvIndex: forecast.current.uv_index,
  weatherCode: forecast.current.weather_code,
  isDay: forecast.current.is_day === 1,
  observedAt: forecast.current.time,
});

const mapDaily = (forecast: ForecastApiResponse): DailyForecastEntry[] =>
  forecast.daily.time.map((date, index) => ({
    date,
    temperatureMin: forecast.daily.temperature_2m_min[index],
    temperatureMax: forecast.daily.temperature_2m_max[index],
    weatherCode: forecast.daily.weather_code[index],
    precipitationProbabilityMax: forecast.daily.precipitation_probability_max[index],
    uvIndexMax: forecast.daily.uv_index_max[index],
    windSpeedMax: forecast.daily.wind_speed_10m_max[index],
  }));
