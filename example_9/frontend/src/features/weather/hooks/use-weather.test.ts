import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useWeather } from './use-weather';
import * as client from '../api/weather-client';
import type { WeatherSnapshot } from '../types';

const SNAPSHOT: WeatherSnapshot = {
  city: {
    id: 1,
    name: 'São Paulo',
    country: 'Brazil',
    latitude: -23.55,
    longitude: -46.63,
    timezone: 'America/Sao_Paulo',
  },
  current: {
    observedAt: '2026-05-07T10:00',
    temperatureC: 22,
    feelsLikeC: 21,
    weatherCode: 1,
    description: 'Predominantemente limpo',
    icon: 'clear',
    windSpeedKmh: 8,
    humidityPercent: 65,
  },
  daily: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-05-0${index + 7}`,
    minTemperatureC: 14,
    maxTemperatureC: 24,
    weatherCode: 1,
    description: 'Predominantemente limpo',
    icon: 'clear' as const,
  })),
  attribution: { provider: 'Open-Meteo', url: 'https://open-meteo.com' },
};

describe('useWeather', () => {
  beforeEach(() => {
    vi.spyOn(client, 'getWeather');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stays idle when input is null', () => {
    const { result } = renderHook(() => useWeather(null));
    expect(result.current.status).toBe('idle');
    expect(result.current.data).toBeNull();
    expect(client.getWeather).not.toHaveBeenCalled();
  });

  it('loads weather on input', async () => {
    vi.mocked(client.getWeather).mockResolvedValue(SNAPSHOT);

    const { result } = renderHook(() =>
      useWeather({ latitude: -23.55, longitude: -46.63, cityLabel: 'SP' }),
    );

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current.data).toEqual(SNAPSHOT);
  });

  it('reports error and refetch retries', async () => {
    vi.mocked(client.getWeather)
      .mockRejectedValueOnce(new client.WeatherApiError('502', 502, 'provider_unavailable'))
      .mockResolvedValueOnce(SNAPSHOT);

    const { result } = renderHook(() =>
      useWeather({ latitude: 1, longitude: 1 }),
    );

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    act(() => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(client.getWeather).toHaveBeenCalledTimes(2);
    expect(result.current.data).toEqual(SNAPSHOT);
  });
});
