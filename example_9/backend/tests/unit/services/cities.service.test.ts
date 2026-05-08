import { describe, it, expect, vi } from 'vitest';
import { createCitiesService } from '../../../src/services/cities.service';
import { ProviderError, ValidationError } from '../../../src/lib/httpError';
import type { OpenMeteoGeocodingClient } from '../../../src/data/clients/openMeteoGeocodingClient';

function buildClient(overrides: Partial<OpenMeteoGeocodingClient> = {}): OpenMeteoGeocodingClient {
  return {
    search: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

describe('citiesService.search', () => {
  it('normalizes geocoding results into City DTOs', async () => {
    const client = buildClient({
      search: vi.fn().mockResolvedValue([
        {
          id: 1,
          name: 'São Paulo',
          latitude: -23.55,
          longitude: -46.63,
          country: 'Brasil',
          country_code: 'BR',
          admin1: 'São Paulo',
          timezone: 'America/Sao_Paulo',
        },
      ]),
    });
    const service = createCitiesService(client);

    const result = await service.search({ query: 'Sao Paulo' });

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 1,
      name: 'São Paulo',
      region: 'São Paulo',
      country: 'Brasil',
      countryCode: 'BR',
      latitude: -23.55,
      longitude: -46.63,
      timezone: 'America/Sao_Paulo',
    });
  });

  it('forwards limit to the client', async () => {
    const search = vi.fn().mockResolvedValue([]);
    const service = createCitiesService(buildClient({ search }));

    await service.search({ query: 'Rio', limit: 8 });

    expect(search).toHaveBeenCalledWith('Rio', 8);
  });

  it('uses default limit when omitted', async () => {
    const search = vi.fn().mockResolvedValue([]);
    const service = createCitiesService(buildClient({ search }));

    await service.search({ query: 'Rio' });

    expect(search).toHaveBeenCalledWith('Rio', 5);
  });

  it('throws ValidationError when query has fewer than 2 characters', async () => {
    const service = createCitiesService(buildClient());

    await expect(service.search({ query: 'a' })).rejects.toBeInstanceOf(ValidationError);
  });

  it('throws ValidationError when query is whitespace only', async () => {
    const service = createCitiesService(buildClient());

    await expect(service.search({ query: '  ' })).rejects.toBeInstanceOf(ValidationError);
  });

  it('propagates ProviderError from client', async () => {
    const client = buildClient({
      search: vi.fn().mockRejectedValue(new ProviderError('http_error', 'down', 502)),
    });
    const service = createCitiesService(client);

    await expect(service.search({ query: 'Rio' })).rejects.toBeInstanceOf(ProviderError);
  });
});
