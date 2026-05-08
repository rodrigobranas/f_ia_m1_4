import { useCallback, useEffect, useRef, useState } from 'react';
import { getWeather, WeatherApiError } from '../api/weather-client';
import type { ApiStatus, WeatherSnapshot } from '../types';

export type UseWeatherInput = {
  latitude: number;
  longitude: number;
  cityLabel?: string;
} | null;

export type UseWeatherResult = {
  data: WeatherSnapshot | null;
  status: ApiStatus;
  error: string | null;
  refetch: () => void;
};

export function useWeather(input: UseWeatherInput): UseWeatherResult {
  const [data, setData] = useState<WeatherSnapshot | null>(null);
  const [status, setStatus] = useState<ApiStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const latitude = input?.latitude;
  const longitude = input?.longitude;
  const cityLabel = input?.cityLabel;

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) {
      abortRef.current?.abort();
      abortRef.current = null;
      setData(null);
      setStatus('idle');
      setError(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('loading');
    setError(null);
    getWeather(
      { latitude, longitude, cityLabel },
      { signal: controller.signal },
    )
      .then((snapshot) => {
        if (controller.signal.aborted) return;
        setData(snapshot);
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setStatus('error');
        setError(toErrorMessage(err));
      });

    return () => {
      controller.abort();
    };
  }, [latitude, longitude, cityLabel, reloadKey]);

  const refetch = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  return { data, status, error, refetch };
}

function toErrorMessage(err: unknown): string {
  if (err instanceof WeatherApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Não foi possível carregar o clima.';
}
