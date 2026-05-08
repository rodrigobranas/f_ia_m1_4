import { ProviderError } from '../../lib/httpError';
import type { RawGeocodingResult } from '../../types/weather';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const DEFAULT_TIMEOUT_MS = 5000;

export interface OpenMeteoGeocodingClient {
  search(query: string, limit: number): Promise<RawGeocodingResult[]>;
}

type GeocodingResponse = {
  results?: RawGeocodingResult[];
};

function getTimeoutMs(): number {
  const raw = process.env.OPEN_METEO_TIMEOUT_MS;
  if (!raw) return DEFAULT_TIMEOUT_MS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS;
  return parsed;
}

function buildUrl(query: string, limit: number): string {
  const params = new URLSearchParams({
    name: query,
    count: String(limit),
    language: 'pt',
    format: 'json',
  });
  return `${GEOCODING_URL}?${params.toString()}`;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

export const openMeteoGeocodingClient: OpenMeteoGeocodingClient = {
  async search(query, limit) {
    const url = buildUrl(query, limit);
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(getTimeoutMs()) });
    } catch (error) {
      if (isAbortError(error)) {
        throw new ProviderError('timeout', 'Timeout ao consultar geocoding Open-Meteo', undefined, error);
      }
      throw new ProviderError('transport_error', 'Falha de transporte ao consultar geocoding Open-Meteo', undefined, error);
    }

    if (!response.ok) {
      throw new ProviderError(
        'http_error',
        `Geocoding Open-Meteo respondeu com status ${response.status}`,
        response.status,
      );
    }

    let payload: GeocodingResponse;
    try {
      payload = (await response.json()) as GeocodingResponse;
    } catch (error) {
      throw new ProviderError('invalid_body', 'Resposta inválida do geocoding Open-Meteo', response.status, error);
    }

    return payload.results ?? [];
  },
};
