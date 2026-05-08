import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useCitySearch } from './use-city-search';
import * as client from '../api/weather-client';

describe('useCitySearch', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('does not request when query is shorter than 2 chars', async () => {
    const spy = vi.spyOn(client, 'searchCities').mockResolvedValue([]);

    const { result } = renderHook(({ q }) => useCitySearch(q, { debounceMs: 300 }), {
      initialProps: { q: 'a' },
    });

    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    expect(spy).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('debounces requests and returns items', async () => {
    const spy = vi.spyOn(client, 'searchCities').mockResolvedValue([
      {
        id: 1,
        name: 'Lisboa',
        country: 'Portugal',
        latitude: 1,
        longitude: 1,
        timezone: 'UTC',
      },
    ]);

    const { result, rerender } = renderHook(
      ({ q }) => useCitySearch(q, { debounceMs: 300 }),
      { initialProps: { q: 'Li' } },
    );

    rerender({ q: 'Lis' });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    expect(spy).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current.items).toHaveLength(1);
  });

  it('reports error state when API fails', async () => {
    vi.spyOn(client, 'searchCities').mockRejectedValue(
      new client.WeatherApiError('Falha', 502, 'provider_unavailable'),
    );

    const { result } = renderHook(() => useCitySearch('Sao'));

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error).toBe('Falha');
    expect(result.current.items).toEqual([]);
  });
});
