import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCurrentWeather, searchLocationByCity } from '../data/open-meteo-client';
import { getCurrentWeatherByCity, getWeatherDescription } from '../services/weather-service';
import { WeatherInputError, WeatherLocationNotFoundError } from '../types/weather';

vi.mock('../data/open-meteo-client', () => ({
  fetchCurrentWeather: vi.fn(),
  searchLocationByCity: vi.fn(),
}));

const mockedSearchLocationByCity = vi.mocked(searchLocationByCity);
const mockedFetchCurrentWeather = vi.mocked(fetchCurrentWeather);

describe('weather service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns current weather for the resolved city', async () => {
    mockedSearchLocationByCity.mockResolvedValue({
      name: 'São Paulo',
      admin1: 'São Paulo',
      country: 'Brasil',
      country_code: 'BR',
      timezone: 'America/Sao_Paulo',
      latitude: -23.5475,
      longitude: -46.63611,
    });
    mockedFetchCurrentWeather.mockResolvedValue({
      current_units: {
        temperature_2m: '°C',
        apparent_temperature: '°C',
        relative_humidity_2m: '%',
        wind_speed_10m: 'km/h',
      },
      current: {
        time: '2026-05-05T20:15',
        temperature_2m: 23,
        apparent_temperature: 24.6,
        relative_humidity_2m: 70,
        wind_speed_10m: 6.1,
        weather_code: 0,
        is_day: 0,
      },
    });

    const weather = await getCurrentWeatherByCity(' São Paulo ');

    expect(mockedSearchLocationByCity).toHaveBeenCalledWith('São Paulo');
    expect(mockedFetchCurrentWeather).toHaveBeenCalledWith(-23.5475, -46.63611);
    expect(weather).toEqual({
      location: {
        name: 'São Paulo',
        admin1: 'São Paulo',
        country: 'Brasil',
        countryCode: 'BR',
        timezone: 'America/Sao_Paulo',
        latitude: -23.5475,
        longitude: -46.63611,
      },
      current: {
        time: '2026-05-05T20:15',
        temperature: { value: 23, unit: '°C' },
        apparentTemperature: { value: 24.6, unit: '°C' },
        relativeHumidity: { value: 70, unit: '%' },
        windSpeed: { value: 6.1, unit: 'km/h' },
        weatherCode: 0,
        weatherDescription: 'Céu limpo',
        isDay: false,
      },
    });
  });

  it('rejects cities shorter than 2 characters', async () => {
    await expect(getCurrentWeatherByCity(' a ')).rejects.toBeInstanceOf(WeatherInputError);
    expect(mockedSearchLocationByCity).not.toHaveBeenCalled();
  });

  it('throws not found when geocoding returns no location', async () => {
    mockedSearchLocationByCity.mockResolvedValue(undefined);

    await expect(getCurrentWeatherByCity('Atlantis')).rejects.toBeInstanceOf(WeatherLocationNotFoundError);
    expect(mockedFetchCurrentWeather).not.toHaveBeenCalled();
  });

  it('maps unknown weather codes to a fallback description', () => {
    expect(getWeatherDescription(1234)).toBe('Condição não identificada');
  });
});
