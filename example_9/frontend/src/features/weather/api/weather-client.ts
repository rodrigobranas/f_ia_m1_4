import type {
  ApiErrorCode,
  ApiErrorPayload,
  City,
  WeatherSnapshot,
} from '../types';

const DEFAULT_API_URL = 'http://localhost:3000';

export class WeatherApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | 'network_error';
  readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    code: ApiErrorCode | 'network_error',
    details?: unknown,
  ) {
    super(message);
    this.name = 'WeatherApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type FetchOptions = {
  signal?: AbortSignal;
};

export type SearchCitiesInput = {
  query: string;
  limit?: number;
};

export type GetWeatherInput = {
  latitude: number;
  longitude: number;
  cityLabel?: string;
};

function getApiUrl(): string {
  const fromEnv = import.meta.env?.VITE_API_URL;
  if (fromEnv && fromEnv.length > 0) return fromEnv.replace(/\/+$/, '');
  return DEFAULT_API_URL;
}

async function request<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const url = `${getApiUrl()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new WeatherApiError(
      'Não foi possível conectar ao servidor.',
      0,
      'network_error',
      error,
    );
  }
  if (!response.ok) {
    const payload = await safeReadError(response);
    throw new WeatherApiError(
      payload?.message ?? 'Falha ao consultar o serviço.',
      response.status,
      payload?.error ?? 'internal_error',
      payload?.details,
    );
  }
  return (await response.json()) as T;
}

async function safeReadError(response: Response): Promise<ApiErrorPayload | null> {
  try {
    const data = (await response.json()) as ApiErrorPayload;
    if (data && typeof data === 'object' && 'error' in data && 'message' in data) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

export async function searchCities(
  input: SearchCitiesInput,
  options: FetchOptions = {},
): Promise<City[]> {
  const params = new URLSearchParams();
  params.set('q', input.query);
  if (input.limit !== undefined) params.set('limit', String(input.limit));
  return request<City[]>(`/api/v1/cities/search?${params.toString()}`, options);
}

export async function getWeather(
  input: GetWeatherInput,
  options: FetchOptions = {},
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams();
  params.set('lat', String(input.latitude));
  params.set('lon', String(input.longitude));
  if (input.cityLabel) params.set('city', input.cityLabel);
  return request<WeatherSnapshot>(`/api/v1/weather?${params.toString()}`, options);
}
