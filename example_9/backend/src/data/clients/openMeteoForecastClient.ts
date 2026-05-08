import { ProviderError } from '../../lib/httpError';
import type { RawForecastResult } from '../../types/weather';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const DEFAULT_TIMEOUT_MS = 5000;

const CURRENT_FIELDS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'wind_speed_10m',
  'weathercode',
].join(',');

const DAILY_FIELDS = ['weathercode', 'temperature_2m_max', 'temperature_2m_min'].join(',');

export type ForecastCoords = {
  latitude: number;
  longitude: number;
};

export interface OpenMeteoForecastClient {
  get(coords: ForecastCoords): Promise<RawForecastResult>;
}

function getTimeoutMs(): number {
  const raw = process.env.OPEN_METEO_TIMEOUT_MS;
  if (!raw) return DEFAULT_TIMEOUT_MS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS;
  return parsed;
}

function buildUrl(coords: ForecastCoords): string {
  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    current: CURRENT_FIELDS,
    daily: DAILY_FIELDS,
    forecast_days: '7',
    timezone: 'auto',
    windspeed_unit: 'kmh',
    temperature_unit: 'celsius',
  });
  return `${FORECAST_URL}?${params.toString()}`;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

export const openMeteoForecastClient: OpenMeteoForecastClient = {
  async get(coords) {
    const url = buildUrl(coords);
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(getTimeoutMs()) });
    } catch (error) {
      if (isAbortError(error)) {
        throw new ProviderError('timeout', 'Timeout ao consultar forecast Open-Meteo', undefined, error);
      }
      throw new ProviderError('transport_error', 'Falha de transporte ao consultar forecast Open-Meteo', undefined, error);
    }

    if (!response.ok) {
      throw new ProviderError(
        'http_error',
        `Forecast Open-Meteo respondeu com status ${response.status}`,
        response.status,
      );
    }

    let payload: RawForecastResult;
    try {
      payload = (await response.json()) as RawForecastResult;
    } catch (error) {
      throw new ProviderError('invalid_body', 'Resposta inválida do forecast Open-Meteo', response.status, error);
    }

    return payload;
  },
};
