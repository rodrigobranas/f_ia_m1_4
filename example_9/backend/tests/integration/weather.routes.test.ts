import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../../src/app';

const realFetch = globalThis.fetch.bind(globalThis);

let server: Server;
let baseUrl = '';
let providerHandler: (url: URL) => Response | Promise<Response> = () => new Response('not configured', { status: 500 });

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function isProviderUrl(url: string): boolean {
  return url.includes('open-meteo.com');
}

beforeAll(async () => {
  const fetchMock = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const target = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (isProviderUrl(target)) {
      return providerHandler(new URL(target));
    }
    return realFetch(input, init);
  });
  vi.stubGlobal('fetch', fetchMock);

  await new Promise<void>((resolve) => {
    server = createApp().listen(0, () => resolve());
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

beforeEach(() => {
  providerHandler = () => new Response('not configured', { status: 500 });
});

describe('GET /api/v1/cities/search', () => {
  it('returns 200 with normalized list for a valid query', async () => {
    providerHandler = (url) => {
      expect(url.pathname).toBe('/v1/search');
      expect(url.searchParams.get('name')).toBe('Sao Paulo');
      return jsonResponse({
        results: [
          {
            id: 3448439,
            name: 'São Paulo',
            latitude: -23.55,
            longitude: -46.63,
            country: 'Brasil',
            country_code: 'BR',
            admin1: 'São Paulo',
            timezone: 'America/Sao_Paulo',
          },
        ],
      });
    };

    const response = await realFetch(`${baseUrl}/api/v1/cities/search?q=Sao%20Paulo`);
    const body = (await response.json()) as Array<{ name: string; country: string }>;

    expect(response.status).toBe(200);
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ name: 'São Paulo', country: 'Brasil' });
  });

  it('returns 400 when q is missing', async () => {
    const response = await realFetch(`${baseUrl}/api/v1/cities/search`);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toBe('invalid_input');
  });

  it('returns 422 when q has fewer than 2 characters', async () => {
    const response = await realFetch(`${baseUrl}/api/v1/cities/search?q=a`);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(422);
    expect(body.error).toBe('invalid_input');
  });

  it('returns 502 when geocoding provider returns 500', async () => {
    providerHandler = () => new Response('boom', { status: 500 });

    const response = await realFetch(`${baseUrl}/api/v1/cities/search?q=Rio`);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(502);
    expect(body.error).toBe('provider_unavailable');
  });
});

describe('GET /api/v1/weather', () => {
  const forecastBody = {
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
      time: ['2026-05-07', '2026-05-08', '2026-05-09', '2026-05-10', '2026-05-11', '2026-05-12', '2026-05-13'],
      weathercode: [2, 1, 0, 3, 61, 95, 2],
      temperature_2m_max: [25, 24, 23, 22, 21, 20, 19],
      temperature_2m_min: [18, 17, 16, 15, 14, 13, 12],
    },
  };

  it('returns 200 with full snapshot for valid coords', async () => {
    providerHandler = (url) => {
      if (url.pathname.endsWith('/v1/forecast')) return jsonResponse(forecastBody);
      if (url.pathname.endsWith('/v1/search')) return jsonResponse({ results: [] });
      return new Response('not configured', { status: 500 });
    };

    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=-23.55&lon=-46.63`);
    const body = (await response.json()) as {
      city: { latitude: number };
      current: { description: string };
      daily: unknown[];
      attribution: { provider: string };
    };

    expect(response.status).toBe(200);
    expect(body.city.latitude).toBeCloseTo(-23.55);
    expect(body.current.description).toBe('Parcialmente nublado');
    expect(body.daily).toHaveLength(7);
    expect(body.attribution.provider).toBe('Open-Meteo');
  });

  it('returns 400 when lat is out of range', async () => {
    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=200&lon=0`);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toBe('invalid_input');
  });

  it('returns 400 when lat or lon is missing', async () => {
    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=-23.55`);

    expect(response.status).toBe(400);
  });

  it('returns 502 when forecast provider returns 500', async () => {
    providerHandler = (url) => {
      if (url.pathname.endsWith('/v1/forecast')) return new Response('boom', { status: 500 });
      return jsonResponse({ results: [] });
    };

    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=-23.55&lon=-46.63`);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(502);
    expect(body.error).toBe('provider_unavailable');
  });

  it('returns 502 when forecast provider throws AbortError', async () => {
    providerHandler = (url) => {
      if (url.pathname.endsWith('/v1/forecast')) {
        const abort = new Error('aborted');
        abort.name = 'AbortError';
        throw abort;
      }
      return jsonResponse({ results: [] });
    };

    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=-23.55&lon=-46.63`);

    expect(response.status).toBe(502);
  });

  it('echoes X-Request-Id when provided', async () => {
    providerHandler = (url) => {
      if (url.pathname.endsWith('/v1/forecast')) return jsonResponse(forecastBody);
      return jsonResponse({ results: [] });
    };

    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=-23.55&lon=-46.63`, {
      headers: { 'X-Request-Id': 'test-correlation-id' },
    });

    expect(response.headers.get('x-request-id')).toBe('test-correlation-id');
  });

  // BUG-01 regression: when the user picks a homonym (Rio, Wisconsin), the
  // service must not return Rio de Janeiro just because it is the most popular
  // match — it has to reconcile the geocoding match against lat/lon.
  it('returns the geocoding match closest to lat/lon when names collide (BUG-01)', async () => {
    const wisconsinForecast = {
      latitude: 43.4391,
      longitude: -89.2376,
      timezone: 'America/Chicago',
      current: {
        time: '2026-05-07T10:00',
        temperature_2m: 18,
        apparent_temperature: 17,
        relative_humidity_2m: 60,
        wind_speed_10m: 9,
        weathercode: 1,
      },
      daily: {
        time: ['2026-05-07', '2026-05-08', '2026-05-09', '2026-05-10', '2026-05-11', '2026-05-12', '2026-05-13'],
        weathercode: [1, 1, 2, 3, 61, 95, 0],
        temperature_2m_max: [22, 21, 20, 19, 18, 17, 22],
        temperature_2m_min: [10, 9, 8, 7, 6, 5, 9],
      },
    };
    providerHandler = (url) => {
      if (url.pathname.endsWith('/v1/forecast')) return jsonResponse(wisconsinForecast);
      if (url.pathname.endsWith('/v1/search')) {
        return jsonResponse({
          results: [
            {
              id: 3451190,
              name: 'Rio de Janeiro',
              latitude: -22.9068,
              longitude: -43.1729,
              country: 'Brasil',
              country_code: 'BR',
              admin1: 'Rio de Janeiro',
              timezone: 'America/Sao_Paulo',
            },
            {
              id: 5264068,
              name: 'Rio',
              latitude: 43.4391,
              longitude: -89.2376,
              country: 'Estados Unidos',
              country_code: 'US',
              admin1: 'Wisconsin',
              timezone: 'America/Chicago',
            },
          ],
        });
      }
      return new Response('not configured', { status: 500 });
    };

    const response = await realFetch(
      `${baseUrl}/api/v1/weather?lat=43.4391&lon=-89.2376&city=${encodeURIComponent('Rio, Wisconsin, Estados Unidos')}`,
    );
    const body = (await response.json()) as { city: { id: number; name: string; region?: string; country: string } };

    expect(response.status).toBe(200);
    expect(body.city.id).toBe(5264068);
    expect(body.city.name).toBe('Rio');
    expect(body.city.region).toBe('Wisconsin');
    expect(body.city.country).toBe('Estados Unidos');
  });

  // BUG-04 regression: when the user grants geolocation, the frontend does
  // not send a cityLabel. The service should still reverse-resolve a real
  // city name via the forecast timezone instead of the placeholder.
  it('resolves the city via timezone when no cityLabel is provided (BUG-04)', async () => {
    providerHandler = (url) => {
      if (url.pathname.endsWith('/v1/forecast')) return jsonResponse(forecastBody);
      if (url.pathname.endsWith('/v1/search')) {
        expect(url.searchParams.get('name')).toBe('Sao Paulo');
        return jsonResponse({
          results: [
            {
              id: 3448439,
              name: 'São Paulo',
              latitude: -23.5505,
              longitude: -46.6333,
              country: 'Brasil',
              country_code: 'BR',
              admin1: 'São Paulo',
              timezone: 'America/Sao_Paulo',
            },
          ],
        });
      }
      return new Response('not configured', { status: 500 });
    };

    const response = await realFetch(`${baseUrl}/api/v1/weather?lat=-23.55&lon=-46.63`);
    const body = (await response.json()) as { city: { name: string; country: string } };

    expect(response.status).toBe(200);
    expect(body.city.name).toBe('São Paulo');
    expect(body.city.country).toBe('Brasil');
  });
});
