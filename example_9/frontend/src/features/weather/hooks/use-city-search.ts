import { useEffect, useRef, useState } from 'react';
import { searchCities, WeatherApiError } from '../api/weather-client';
import type { ApiStatus, City } from '../types';

const DEFAULT_DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

export type UseCitySearchOptions = {
  debounceMs?: number;
  limit?: number;
  enabled?: boolean;
};

export type UseCitySearchResult = {
  items: City[];
  status: ApiStatus;
  error: string | null;
};

export function useCitySearch(
  query: string,
  options: UseCitySearchOptions = {},
): UseCitySearchResult {
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const limit = options.limit ?? 5;
  const enabled = options.enabled ?? true;
  const [items, setItems] = useState<City[]>([]);
  const [status, setStatus] = useState<ApiStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!enabled || trimmed.length < MIN_QUERY_LENGTH) {
      abortRef.current?.abort();
      abortRef.current = null;
      setItems([]);
      setStatus('idle');
      setError(null);
      return;
    }

    const timer = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setStatus('loading');
      setError(null);
      searchCities({ query: trimmed, limit }, { signal: controller.signal })
        .then((result) => {
          if (controller.signal.aborted) return;
          setItems(result);
          setStatus('success');
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setItems([]);
          setStatus('error');
          setError(toErrorMessage(err));
        });
    }, debounceMs);

    return () => {
      clearTimeout(timer);
    };
  }, [query, debounceMs, limit, enabled]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return { items, status, error };
}

function toErrorMessage(err: unknown): string {
  if (err instanceof WeatherApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Não foi possível buscar cidades.';
}
