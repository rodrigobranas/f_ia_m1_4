import { WeatherProviderError } from '../types/weather';

interface OpenMeteoGeocodingLocation {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  timezone: string;
  admin1?: string;
}

interface OpenMeteoGeocodingResponse {
  results?: OpenMeteoGeocodingLocation[];
}

interface OpenMeteoForecastResponse {
  current_units: {
    temperature_2m: string;
    apparent_temperature: string;
    relative_humidity_2m: string;
    wind_speed_10m: string;
  };
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    is_day: number;
  };
}

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const CURRENT_WEATHER_VARIABLES = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'weather_code',
  'wind_speed_10m',
  'is_day',
].join(',');

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNumber = (value: unknown): value is number => typeof value === 'number';

const isString = (value: unknown): value is string => typeof value === 'string';

const isGeocodingLocation = (value: unknown): value is OpenMeteoGeocodingLocation => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isString(value.name) &&
    isNumber(value.latitude) &&
    isNumber(value.longitude) &&
    isString(value.country) &&
    isString(value.country_code) &&
    isString(value.timezone) &&
    (value.admin1 === undefined || isString(value.admin1))
  );
};

const isGeocodingResponse = (value: unknown): value is OpenMeteoGeocodingResponse => {
  if (!isRecord(value)) {
    return false;
  }

  return value.results === undefined || (Array.isArray(value.results) && value.results.every(isGeocodingLocation));
};

const isForecastResponse = (value: unknown): value is OpenMeteoForecastResponse => {
  if (!isRecord(value) || !isRecord(value.current_units) || !isRecord(value.current)) {
    return false;
  }

  return (
    isString(value.current_units.temperature_2m) &&
    isString(value.current_units.apparent_temperature) &&
    isString(value.current_units.relative_humidity_2m) &&
    isString(value.current_units.wind_speed_10m) &&
    isString(value.current.time) &&
    isNumber(value.current.temperature_2m) &&
    isNumber(value.current.apparent_temperature) &&
    isNumber(value.current.relative_humidity_2m) &&
    isNumber(value.current.wind_speed_10m) &&
    isNumber(value.current.weather_code) &&
    isNumber(value.current.is_day)
  );
};

const fetchJson = async (url: URL): Promise<unknown> => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new WeatherProviderError('Não foi possível consultar o provedor de clima.');
  }

  return response.json();
};

export const searchLocationByCity = async (city: string): Promise<OpenMeteoGeocodingLocation | undefined> => {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', city);
  url.searchParams.set('count', '1');
  url.searchParams.set('language', 'pt');
  url.searchParams.set('format', 'json');

  const data = await fetchJson(url);

  if (!isGeocodingResponse(data)) {
    throw new WeatherProviderError('A resposta de geocodificação veio em um formato inesperado.');
  }

  return data.results?.[0];
};

export const fetchCurrentWeather = async (
  latitude: number,
  longitude: number,
): Promise<OpenMeteoForecastResponse> => {
  const url = new URL(FORECAST_URL);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('current', CURRENT_WEATHER_VARIABLES);
  url.searchParams.set('timezone', 'auto');

  const data = await fetchJson(url);

  if (!isForecastResponse(data)) {
    throw new WeatherProviderError('A resposta de previsão veio em um formato inesperado.');
  }

  return data;
};
