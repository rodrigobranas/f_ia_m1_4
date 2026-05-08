import { describe, it, expect, vi } from 'vitest';
import { createWeatherService } from '../../../src/services/weather.service';
import { ProviderError } from '../../../src/lib/httpError';
import type { OpenMeteoForecastClient } from '../../../src/data/clients/openMeteoForecastClient';
import type { OpenMeteoGeocodingClient } from '../../../src/data/clients/openMeteoGeocodingClient';
import type { RawForecastResult, RawGeocodingResult } from '../../../src/types/weather';

const baseForecast: RawForecastResult = {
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
    weathercode: [0, 1, 2, 3, 61, 95, 999],
    temperature_2m_max: [25, 24, 23, 22, 21, 20, 19],
    temperature_2m_min: [18, 17, 16, 15, 14, 13, 12],
  },
};

function buildForecastClient(payload: RawForecastResult = baseForecast): OpenMeteoForecastClient {
  return { get: vi.fn().mockResolvedValue(payload) };
}

function buildGeocodingClient(results: RawGeocodingResult[] = []): OpenMeteoGeocodingClient {
  return { search: vi.fn().mockResolvedValue(results) };
}

describe('weatherService.getSnapshot', () => {
  it('builds a complete snapshot with mapped weather codes', async () => {
    const service = createWeatherService(buildForecastClient(), buildGeocodingClient());

    const snapshot = await service.getSnapshot({ latitude: -23.55, longitude: -46.63 });

    expect(snapshot.current.description).toBe('Parcialmente nublado');
    expect(snapshot.current.icon).toBe('partly-cloudy');
    expect(snapshot.current.temperatureC).toBe(22.5);
    expect(snapshot.daily).toHaveLength(7);
    expect(snapshot.daily[0]).toMatchObject({ date: '2026-05-07', minTemperatureC: 18, maxTemperatureC: 25 });
    expect(snapshot.daily[6].description).toBe('Condição desconhecida');
    expect(snapshot.attribution).toEqual({ provider: 'Open-Meteo', url: 'https://open-meteo.com/' });
  });

  it('uses geocoding match when cityLabel is provided', async () => {
    const geocoding = buildGeocodingClient([
      {
        id: 99,
        name: 'São Paulo',
        latitude: -23.55,
        longitude: -46.63,
        country: 'Brasil',
        country_code: 'BR',
        admin1: 'São Paulo',
        timezone: 'America/Sao_Paulo',
      },
    ]);
    const service = createWeatherService(buildForecastClient(), geocoding);

    const snapshot = await service.getSnapshot({ latitude: -23.55, longitude: -46.63, cityLabel: 'São Paulo' });

    expect(snapshot.city).toMatchObject({ id: 99, name: 'São Paulo', country: 'Brasil' });
    expect(geocoding.search).toHaveBeenCalledWith('São Paulo', 10);
  });

  it('falls back to cityLabel when geocoding returns nothing', async () => {
    const service = createWeatherService(buildForecastClient(), buildGeocodingClient([]));

    const snapshot = await service.getSnapshot({ latitude: -23.55, longitude: -46.63, cityLabel: 'Vila Oculta' });

    expect(snapshot.city.name).toBe('Vila Oculta');
    expect(snapshot.city.country).toBe('');
  });

  it('uses placeholder name when cityLabel and geocoding match are absent', async () => {
    const service = createWeatherService(buildForecastClient(), buildGeocodingClient([]));

    const snapshot = await service.getSnapshot({ latitude: -23.55, longitude: -46.63 });

    expect(snapshot.city.name).toBe('Localização selecionada');
  });

  it('does not fail when geocoding fallback throws', async () => {
    const geocoding: OpenMeteoGeocodingClient = {
      search: vi.fn().mockRejectedValue(new ProviderError('http_error', 'down', 500)),
    };
    const service = createWeatherService(buildForecastClient(), geocoding);

    const snapshot = await service.getSnapshot({ latitude: 0, longitude: 0, cityLabel: 'Curitiba' });

    expect(snapshot.city.name).toBe('Curitiba');
  });

  it('throws ProviderError when current data is missing', async () => {
    const broken: RawForecastResult = { ...baseForecast, current: undefined };
    const service = createWeatherService(buildForecastClient(broken), buildGeocodingClient());

    await expect(service.getSnapshot({ latitude: 0, longitude: 0 })).rejects.toBeInstanceOf(ProviderError);
  });

  it('throws ProviderError when daily forecast is missing', async () => {
    const broken: RawForecastResult = { ...baseForecast, daily: undefined };
    const service = createWeatherService(buildForecastClient(broken), buildGeocodingClient());

    await expect(service.getSnapshot({ latitude: 0, longitude: 0 })).rejects.toBeInstanceOf(ProviderError);
  });

  // BUG-01 regression: when geocoding returns multiple homonyms, the service must
  // pick the city closest to the requested lat/lon, not the most popular result.
  it('picks the geocoding match closest to the requested coordinates (homonym disambiguation)', async () => {
    const rioForecast: RawForecastResult = {
      ...baseForecast,
      latitude: 43.4391,
      longitude: -89.2376,
      timezone: 'America/Chicago',
    };
    const matches: RawGeocodingResult[] = [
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
    ];
    const geocoding = buildGeocodingClient(matches);
    const service = createWeatherService(buildForecastClient(rioForecast), geocoding);

    const snapshot = await service.getSnapshot({
      latitude: 43.4391,
      longitude: -89.2376,
      cityLabel: 'Rio',
    });

    expect(snapshot.city).toMatchObject({
      id: 5264068,
      name: 'Rio',
      region: 'Wisconsin',
      country: 'Estados Unidos',
    });
  });

  it('discards geocoding matches that are farther than the threshold from the requested coordinates', async () => {
    const rioForecast: RawForecastResult = {
      ...baseForecast,
      latitude: 43.4391,
      longitude: -89.2376,
      timezone: 'America/Chicago',
    };
    const farMatches: RawGeocodingResult[] = [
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
    ];
    const geocoding = buildGeocodingClient(farMatches);
    const service = createWeatherService(buildForecastClient(rioForecast), geocoding);

    const snapshot = await service.getSnapshot({
      latitude: 43.4391,
      longitude: -89.2376,
      cityLabel: 'Rio',
    });

    expect(snapshot.city.name).toBe('Rio');
    expect(snapshot.city.country).toBe('');
  });

  // BUG-01 regression (variant): when the frontend sends a composite label like
  // "Rio, Wisconsin, EUA", the service should still find the right match by
  // peeling off the head of the label and reconciling via lat/lon.
  it('handles composite labels by extracting the city head before searching', async () => {
    const rioForecast: RawForecastResult = {
      ...baseForecast,
      latitude: 43.4391,
      longitude: -89.2376,
      timezone: 'America/Chicago',
    };
    const labelMatches: RawGeocodingResult[] = [];
    const headMatches: RawGeocodingResult[] = [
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
    ];
    const search = vi
      .fn()
      .mockResolvedValueOnce(labelMatches)
      .mockResolvedValueOnce(headMatches);
    const geocoding: OpenMeteoGeocodingClient = { search };
    const service = createWeatherService(buildForecastClient(rioForecast), geocoding);

    const snapshot = await service.getSnapshot({
      latitude: 43.4391,
      longitude: -89.2376,
      cityLabel: 'Rio, Wisconsin, Estados Unidos',
    });

    expect(snapshot.city.name).toBe('Rio');
    expect(search).toHaveBeenNthCalledWith(1, 'Rio, Wisconsin, Estados Unidos', 10);
    expect(search).toHaveBeenNthCalledWith(2, 'Rio', 10);
  });

  // BUG-04 regression: when the user uses geolocation (no cityLabel), the
  // service should still resolve a real city name by deriving a query from
  // the forecast's IANA timezone instead of falling back to the placeholder.
  it('resolves the city from timezone when no cityLabel is provided', async () => {
    const matches: RawGeocodingResult[] = [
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
    ];
    const geocoding = buildGeocodingClient(matches);
    const service = createWeatherService(buildForecastClient(), geocoding);

    const snapshot = await service.getSnapshot({ latitude: -23.55, longitude: -46.63 });

    expect(snapshot.city).toMatchObject({
      id: 3448439,
      name: 'São Paulo',
      region: 'São Paulo',
      country: 'Brasil',
    });
    expect(geocoding.search).toHaveBeenCalledWith('Sao Paulo', 10);
  });

  it('falls back to placeholder when timezone-derived query yields no nearby match', async () => {
    const farFromTimezoneMatch: RawGeocodingResult[] = [
      {
        id: 1,
        name: 'Other',
        latitude: 0,
        longitude: 0,
        country: 'Nowhere',
        timezone: 'UTC',
      },
    ];
    const geocoding = buildGeocodingClient(farFromTimezoneMatch);
    const service = createWeatherService(buildForecastClient(), geocoding);

    const snapshot = await service.getSnapshot({ latitude: -23.55, longitude: -46.63 });

    expect(snapshot.city.name).toBe('Localização selecionada');
  });
});
