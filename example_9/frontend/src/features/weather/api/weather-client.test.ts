import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WeatherApiError,
  getWeather,
  searchCities,
} from './weather-client';

describe('weather-client', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('searchCities', () => {
    it('builds request URL with query and limit', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await searchCities({ query: 'São Paulo', limit: 8 });

      const requestedUrl = fetchMock.mock.calls[0]?.[0];
      expect(requestedUrl).toContain('/api/v1/cities/search');
      expect(requestedUrl).toContain('q=S%C3%A3o+Paulo');
      expect(requestedUrl).toContain('limit=8');
    });

    it('returns parsed cities on 200', async () => {
      const cities = [
        { id: 1, name: 'Lisboa', country: 'Portugal', latitude: 0, longitude: 0, timezone: 'UTC' },
      ];
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify(cities), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await searchCities({ query: 'Lis' });
      expect(result).toEqual(cities);
    });

    it('throws WeatherApiError with payload error on non-OK response', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'invalid_input', message: 'Termo muito curto.' }),
          { status: 422, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(searchCities({ query: 'a' })).rejects.toMatchObject({
        name: 'WeatherApiError',
        status: 422,
        code: 'invalid_input',
        message: 'Termo muito curto.',
      });
    });

    it('throws network error when fetch fails', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

      await expect(searchCities({ query: 'aaa' })).rejects.toBeInstanceOf(WeatherApiError);
    });
  });

  describe('getWeather', () => {
    it('builds request URL with lat/lon/city', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await getWeather({ latitude: -23.55, longitude: -46.63, cityLabel: 'São Paulo' });

      const requestedUrl = fetchMock.mock.calls[0]?.[0];
      expect(requestedUrl).toContain('/api/v1/weather');
      expect(requestedUrl).toContain('lat=-23.55');
      expect(requestedUrl).toContain('lon=-46.63');
      expect(requestedUrl).toContain('city=S%C3%A3o+Paulo');
    });

    it('throws WeatherApiError on 502', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'provider_unavailable', message: 'Serviço externo indisponível.' }),
          { status: 502, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(
        getWeather({ latitude: 0, longitude: 0 }),
      ).rejects.toMatchObject({
        status: 502,
        code: 'provider_unavailable',
      });
    });

    it('propagates AbortError when request is aborted', async () => {
      const controller = new AbortController();
      const abortError = new DOMException('aborted', 'AbortError');
      fetchMock.mockRejectedValueOnce(abortError);
      controller.abort();

      await expect(
        getWeather({ latitude: 1, longitude: 2 }, { signal: controller.signal }),
      ).rejects.toBe(abortError);
    });
  });
});
