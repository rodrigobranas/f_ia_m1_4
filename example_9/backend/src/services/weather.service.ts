import { ProviderError } from '../lib/httpError';
import { mapWeatherCode } from '../lib/weatherCodeMap';
import { deriveCityNameFromTimezone, haversineDistanceKm } from '../lib/geo';
import type { OpenMeteoForecastClient } from '../data/clients/openMeteoForecastClient';
import { openMeteoForecastClient } from '../data/clients/openMeteoForecastClient';
import type { OpenMeteoGeocodingClient } from '../data/clients/openMeteoGeocodingClient';
import { openMeteoGeocodingClient } from '../data/clients/openMeteoGeocodingClient';
import type {
  City,
  CurrentWeather,
  ForecastDay,
  RawForecastResult,
  RawGeocodingResult,
  WeatherSnapshot,
} from '../types/weather';

const ATTRIBUTION_URL = 'https://open-meteo.com/';
const GEOCODING_CANDIDATE_LIMIT = 10;
const GEOCODING_MAX_DISTANCE_KM = 50;

export type WeatherSnapshotInput = {
  latitude: number;
  longitude: number;
  cityLabel?: string;
};

export interface WeatherService {
  getSnapshot(input: WeatherSnapshotInput): Promise<WeatherSnapshot>;
}

function buildCity(forecast: RawForecastResult, geocodingMatch: RawGeocodingResult | undefined, fallbackLabel?: string): City {
  if (geocodingMatch) {
    return {
      id: geocodingMatch.id,
      name: geocodingMatch.name,
      region: geocodingMatch.admin1,
      country: geocodingMatch.country,
      countryCode: geocodingMatch.country_code,
      latitude: forecast.latitude,
      longitude: forecast.longitude,
      timezone: forecast.timezone,
    };
  }
  const label = fallbackLabel?.trim();
  return {
    id: 0,
    name: label && label.length > 0 ? label : 'Localização selecionada',
    country: '',
    latitude: forecast.latitude,
    longitude: forecast.longitude,
    timezone: forecast.timezone,
  };
}

function buildCurrent(forecast: RawForecastResult): CurrentWeather {
  const current = forecast.current;
  if (!current) {
    throw new ProviderError('invalid_body', 'Resposta de forecast sem dados atuais');
  }
  const { description, icon } = mapWeatherCode(current.weathercode);
  return {
    observedAt: current.time,
    temperatureC: current.temperature_2m,
    feelsLikeC: current.apparent_temperature,
    weatherCode: current.weathercode,
    description,
    icon,
    windSpeedKmh: current.wind_speed_10m,
    humidityPercent: current.relative_humidity_2m,
  };
}

function buildDaily(forecast: RawForecastResult): ForecastDay[] {
  const daily = forecast.daily;
  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    throw new ProviderError('invalid_body', 'Resposta de forecast sem previsão diária');
  }
  return daily.time.map((date, index) => {
    const code = daily.weathercode[index];
    const { description, icon } = mapWeatherCode(code);
    return {
      date,
      minTemperatureC: daily.temperature_2m_min[index],
      maxTemperatureC: daily.temperature_2m_max[index],
      weatherCode: code,
      description,
      icon,
    };
  });
}

function pickClosestMatch(
  matches: RawGeocodingResult[],
  target: { latitude: number; longitude: number },
): RawGeocodingResult | undefined {
  if (matches.length === 0) return undefined;
  let best: { match: RawGeocodingResult; distance: number } | undefined;
  for (const match of matches) {
    const distance = haversineDistanceKm(
      { latitude: match.latitude, longitude: match.longitude },
      target,
    );
    if (!best || distance < best.distance) {
      best = { match, distance };
    }
  }
  if (!best) return undefined;
  if (best.distance > GEOCODING_MAX_DISTANCE_KM) return undefined;
  return best.match;
}

function buildSearchQueries(cityLabel: string | undefined, timezone: string): string[] {
  const seen = new Set<string>();
  const queries: string[] = [];
  const addQuery = (raw: string | undefined) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (trimmed.length < 2) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    queries.push(trimmed);
  };
  const label = cityLabel?.trim();
  addQuery(label);
  if (label) {
    const head = label.split(',')[0];
    addQuery(head);
  }
  addQuery(deriveCityNameFromTimezone(timezone));
  return queries;
}

async function resolveCity(
  geocodingClient: OpenMeteoGeocodingClient,
  target: { latitude: number; longitude: number },
  cityLabel: string | undefined,
  timezone: string,
): Promise<RawGeocodingResult | undefined> {
  const queries = buildSearchQueries(cityLabel, timezone);
  for (const query of queries) {
    try {
      const matches = await geocodingClient.search(query, GEOCODING_CANDIDATE_LIMIT);
      const closest = pickClosestMatch(matches, target);
      if (closest) return closest;
    } catch {
      // try next query
    }
  }
  return undefined;
}

export function createWeatherService(
  forecastClient: OpenMeteoForecastClient = openMeteoForecastClient,
  geocodingClient: OpenMeteoGeocodingClient = openMeteoGeocodingClient,
): WeatherService {
  return {
    async getSnapshot({ latitude, longitude, cityLabel }) {
      const forecast = await forecastClient.get({ latitude, longitude });
      const geocodingMatch = await resolveCity(
        geocodingClient,
        { latitude, longitude },
        cityLabel,
        forecast.timezone,
      );
      return {
        city: buildCity(forecast, geocodingMatch, cityLabel),
        current: buildCurrent(forecast),
        daily: buildDaily(forecast),
        attribution: { provider: 'Open-Meteo', url: ATTRIBUTION_URL },
      };
    },
  };
}

export const weatherService = createWeatherService();
