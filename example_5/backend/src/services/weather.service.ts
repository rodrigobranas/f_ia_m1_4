import {
  fetchForecast,
  geocodeCity,
  OpenMeteoUnavailableError,
} from "../data/open-meteo.client";
import { GeocodingResult, WeatherResponse } from "../types/weather";

export class CityNotFoundError extends Error {
  constructor(city: string) {
    super(`City not found: ${city}`);
    this.name = "CityNotFoundError";
  }
}

export class InvalidCityError extends Error {
  constructor(message = "Invalid city parameter") {
    super(message);
    this.name = "InvalidCityError";
  }
}

export { OpenMeteoUnavailableError };

const MIN_CITY_LENGTH = 2;

const sanitizeCity = (raw: string): string => raw.trim();

const isValidCity = (city: string): boolean =>
  city.length >= MIN_CITY_LENGTH && /\p{L}/u.test(city);

const buildWeatherResponse = async (location: GeocodingResult): Promise<WeatherResponse> => {
  const forecast = await fetchForecast(location.latitude, location.longitude);

  const todayPrecipitation = forecast.daily.precipitation_probability_max[0] ?? 0;
  const todayUvIndex = forecast.daily.uv_index_max[0] ?? 0;

  const daily = forecast.daily.time.map((date, index) => ({
    date,
    weatherCode: forecast.daily.weather_code[index] ?? 0,
    temperatureMax: forecast.daily.temperature_2m_max[index] ?? 0,
    temperatureMin: forecast.daily.temperature_2m_min[index] ?? 0,
    precipitationProbability: forecast.daily.precipitation_probability_max[index] ?? 0,
    uvIndexMax: forecast.daily.uv_index_max[index] ?? 0,
  }));

  return {
    location: {
      name: location.name,
      country: location.country,
      region: location.admin1,
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: forecast.timezone ?? location.timezone,
    },
    current: {
      temperature: forecast.current.temperature_2m,
      apparentTemperature: forecast.current.apparent_temperature,
      humidity: forecast.current.relative_humidity_2m,
      windSpeed: forecast.current.wind_speed_10m,
      weatherCode: forecast.current.weather_code,
      isDay: forecast.current.is_day === 1,
      precipitationProbability: todayPrecipitation,
      uvIndex: todayUvIndex,
    },
    daily,
  };
};

export const getWeatherByCity = async (rawCity: string): Promise<WeatherResponse> => {
  const city = sanitizeCity(rawCity);
  if (!isValidCity(city)) throw new InvalidCityError();

  const location = await geocodeCity(city);
  if (!location) throw new CityNotFoundError(city);

  return buildWeatherResponse(location);
};

const isValidCoordinate = (latitude: number, longitude: number): boolean =>
  Number.isFinite(latitude) &&
  Number.isFinite(longitude) &&
  latitude >= -90 &&
  latitude <= 90 &&
  longitude >= -180 &&
  longitude <= 180;

export const getWeatherByCoordinates = async (
  latitude: number,
  longitude: number
): Promise<WeatherResponse> => {
  if (!isValidCoordinate(latitude, longitude))
    throw new InvalidCityError("Invalid coordinates");

  const location: GeocodingResult = {
    name: "Localização atual",
    country: "",
    latitude,
    longitude,
  };
  return buildWeatherResponse(location);
};
