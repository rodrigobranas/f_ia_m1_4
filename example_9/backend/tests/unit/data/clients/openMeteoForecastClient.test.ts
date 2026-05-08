import { describe, it, expect, vi, afterEach } from 'vitest';
import { openMeteoForecastClient } from '../../../../src/data/clients/openMeteoForecastClient';
import { ProviderError } from '../../../../src/lib/httpError';

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const samplePayload = {
  latitude: -23.55,
  longitude: -46.63,
  timezone: 'America/Sao_Paulo',
  current: {
    time: '2026-05-07T10:00',
    temperature_2m: 22.5,
    apparent_temperature: 21.8,
    relative_humidity_2m: 70,
    wind_speed_10m: 12.3,
    weathercode: 2,
  },
  daily: {
    time: ['2026-05-07'],
    weathercode: [2],
    temperature_2m_max: [25],
    temperature_2m_min: [18],
  },
};

describe('openMeteoForecastClient.get', () => {
  it('builds URL with required forecast querystring', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(samplePayload));
    vi.stubGlobal('fetch', fetchMock);

    await openMeteoForecastClient.get({ latitude: -23.55, longitude: -46.63 });

    const [requestUrl] = fetchMock.mock.calls[0] as [string, RequestInit];
    const url = new URL(requestUrl);
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(url.searchParams.get('latitude')).toBe('-23.55');
    expect(url.searchParams.get('longitude')).toBe('-46.63');
    expect(url.searchParams.get('current')).toContain('temperature_2m');
    expect(url.searchParams.get('current')).toContain('apparent_temperature');
    expect(url.searchParams.get('current')).toContain('relative_humidity_2m');
    expect(url.searchParams.get('current')).toContain('wind_speed_10m');
    expect(url.searchParams.get('current')).toContain('weathercode');
    expect(url.searchParams.get('daily')).toContain('weathercode');
    expect(url.searchParams.get('daily')).toContain('temperature_2m_max');
    expect(url.searchParams.get('daily')).toContain('temperature_2m_min');
    expect(url.searchParams.get('forecast_days')).toBe('7');
    expect(url.searchParams.get('timezone')).toBe('auto');
    expect(url.searchParams.get('windspeed_unit')).toBe('kmh');
    expect(url.searchParams.get('temperature_unit')).toBe('celsius');
  });

  it('returns the parsed payload', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(samplePayload)));

    const result = await openMeteoForecastClient.get({ latitude: -23.55, longitude: -46.63 });

    expect(result.timezone).toBe('America/Sao_Paulo');
    expect(result.current?.weathercode).toBe(2);
  });

  it('throws ProviderError(http_error) on non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('boom', { status: 503 })));

    await expect(openMeteoForecastClient.get({ latitude: 0, longitude: 0 })).rejects.toMatchObject({
      name: 'ProviderError',
      reason: 'http_error',
      providerStatus: 503,
    });
  });

  it('throws ProviderError(timeout) on AbortError', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(openMeteoForecastClient.get({ latitude: 0, longitude: 0 })).rejects.toBeInstanceOf(ProviderError);
    await expect(openMeteoForecastClient.get({ latitude: 0, longitude: 0 })).rejects.toMatchObject({
      reason: 'timeout',
    });
  });
});
