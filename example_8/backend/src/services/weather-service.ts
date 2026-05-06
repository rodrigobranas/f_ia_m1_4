import { fetchCurrentWeather, searchLocationByCity } from '../data/open-meteo-client';
import {
  CurrentWeatherResponse,
  WeatherInputError,
  WeatherLocationNotFoundError,
} from '../types/weather';

const MIN_CITY_LENGTH = 2;

const weatherDescriptions = new Map<number, string>([
  [0, 'Céu limpo'],
  [1, 'Principalmente limpo'],
  [2, 'Parcialmente nublado'],
  [3, 'Nublado'],
  [45, 'Nevoeiro'],
  [48, 'Nevoeiro com geada'],
  [51, 'Garoa leve'],
  [53, 'Garoa moderada'],
  [55, 'Garoa intensa'],
  [61, 'Chuva fraca'],
  [63, 'Chuva moderada'],
  [65, 'Chuva forte'],
  [71, 'Neve fraca'],
  [73, 'Neve moderada'],
  [75, 'Neve forte'],
  [80, 'Pancadas de chuva leves'],
  [81, 'Pancadas de chuva moderadas'],
  [82, 'Pancadas de chuva fortes'],
  [95, 'Trovoadas'],
  [96, 'Trovoadas com granizo leve'],
  [99, 'Trovoadas com granizo forte'],
]);

export const getWeatherDescription = (weatherCode: number): string =>
  weatherDescriptions.get(weatherCode) ?? 'Condição não identificada';

export const getCurrentWeatherByCity = async (city: string): Promise<CurrentWeatherResponse> => {
  const normalizedCity = city.trim();

  if (normalizedCity.length < MIN_CITY_LENGTH) {
    throw new WeatherInputError('Informe uma cidade com pelo menos 2 caracteres.');
  }

  const location = await searchLocationByCity(normalizedCity);

  if (!location) {
    throw new WeatherLocationNotFoundError('Não encontramos uma cidade com esse nome.');
  }

  const forecast = await fetchCurrentWeather(location.latitude, location.longitude);

  return {
    location: {
      name: location.name,
      admin1: location.admin1,
      country: location.country,
      countryCode: location.country_code,
      timezone: location.timezone,
      latitude: location.latitude,
      longitude: location.longitude,
    },
    current: {
      time: forecast.current.time,
      temperature: {
        value: forecast.current.temperature_2m,
        unit: forecast.current_units.temperature_2m,
      },
      apparentTemperature: {
        value: forecast.current.apparent_temperature,
        unit: forecast.current_units.apparent_temperature,
      },
      relativeHumidity: {
        value: forecast.current.relative_humidity_2m,
        unit: forecast.current_units.relative_humidity_2m,
      },
      windSpeed: {
        value: forecast.current.wind_speed_10m,
        unit: forecast.current_units.wind_speed_10m,
      },
      weatherCode: forecast.current.weather_code,
      weatherDescription: getWeatherDescription(forecast.current.weather_code),
      isDay: forecast.current.is_day === 1,
    },
  };
};
