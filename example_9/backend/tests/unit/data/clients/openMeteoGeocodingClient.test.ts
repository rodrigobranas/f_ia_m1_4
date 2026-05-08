import { describe, it, expect, vi, afterEach } from 'vitest';
import { openMeteoGeocodingClient } from '../../../../src/data/clients/openMeteoGeocodingClient';
import { ProviderError } from '../../../../src/lib/httpError';

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('openMeteoGeocodingClient.search', () => {
  it('builds URL with name, count, language=pt and format=json', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ results: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await openMeteoGeocodingClient.search('Sao Paulo', 7);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [requestUrl] = fetchMock.mock.calls[0] as [string, RequestInit];
    const url = new URL(requestUrl);
    expect(url.origin + url.pathname).toBe('https://geocoding-api.open-meteo.com/v1/search');
    expect(url.searchParams.get('name')).toBe('Sao Paulo');
    expect(url.searchParams.get('count')).toBe('7');
    expect(url.searchParams.get('language')).toBe('pt');
    expect(url.searchParams.get('format')).toBe('json');
  });

  it('returns the results array when present', async () => {
    const sample = [{ id: 1, name: 'Rio', latitude: 1, longitude: 2, country: 'BR', timezone: 'America/Sao_Paulo' }];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ results: sample })));

    const result = await openMeteoGeocodingClient.search('Rio', 5);

    expect(result).toEqual(sample);
  });

  it('returns empty array when results field absent', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})));

    const result = await openMeteoGeocodingClient.search('xyz', 5);

    expect(result).toEqual([]);
  });

  it('throws ProviderError(http_error) on non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('boom', { status: 500 })));

    await expect(openMeteoGeocodingClient.search('Rio', 5)).rejects.toMatchObject({
      name: 'ProviderError',
      reason: 'http_error',
      providerStatus: 500,
    });
  });

  it('throws ProviderError(timeout) on AbortError', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(openMeteoGeocodingClient.search('Rio', 5)).rejects.toBeInstanceOf(ProviderError);
    await expect(openMeteoGeocodingClient.search('Rio', 5)).rejects.toMatchObject({ reason: 'timeout' });
  });

  it('throws ProviderError(invalid_body) on JSON parse failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not-json', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })));

    await expect(openMeteoGeocodingClient.search('Rio', 5)).rejects.toMatchObject({ reason: 'invalid_body' });
  });
});
