import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { WeatherPage } from './weather-page';
import * as client from '@/features/weather/api/weather-client';
import type { WeatherSnapshot } from '@/features/weather/types';

const CITY = {
  id: 1,
  name: 'São Paulo',
  region: 'SP',
  country: 'Brazil',
  latitude: -23.55,
  longitude: -46.63,
  timezone: 'America/Sao_Paulo',
};

const SNAPSHOT: WeatherSnapshot = {
  city: CITY,
  current: {
    observedAt: '2026-05-07T10:30:00',
    temperatureC: 22,
    feelsLikeC: 21,
    weatherCode: 1,
    description: 'Predominantemente limpo',
    icon: 'clear',
    windSpeedKmh: 9,
    humidityPercent: 60,
  },
  daily: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-05-${String(index + 7).padStart(2, '0')}`,
    minTemperatureC: 14,
    maxTemperatureC: 24,
    weatherCode: 1,
    description: 'Predominantemente limpo',
    icon: 'clear' as const,
  })),
  attribution: { provider: 'Open-Meteo', url: 'https://open-meteo.com' },
};

describe('WeatherPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('shows the empty state on first load', () => {
    render(<WeatherPage />);
    expect(
      screen.getByRole('heading', { name: /comece buscando uma cidade/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /confira o clima de qualquer cidade/i }),
    ).toBeInTheDocument();
  });

  it('searches, selects, and renders weather snapshot', async () => {
    vi.spyOn(client, 'searchCities').mockResolvedValue([CITY]);
    vi.spyOn(client, 'getWeather').mockResolvedValue(SNAPSHOT);

    render(<WeatherPage />);
    const input = screen.getByLabelText(/buscar cidade/i);
    fireEvent.change(input, { target: { value: 'São' } });

    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    fireEvent.mouseDown(screen.getByRole('option'));

    await waitFor(() => {
      expect(client.getWeather).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 2, name: /são paulo/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/22°C/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /previsão para os próximos dias/i })).toBeInTheDocument();
  });

  it('shows error state with retry that re-runs the request', async () => {
    vi.spyOn(client, 'searchCities').mockResolvedValue([CITY]);
    vi.spyOn(client, 'getWeather')
      .mockRejectedValueOnce(
        new client.WeatherApiError('Indisponível', 502, 'provider_unavailable'),
      )
      .mockResolvedValueOnce(SNAPSHOT);

    render(<WeatherPage />);
    fireEvent.change(screen.getByLabelText(/buscar cidade/i), {
      target: { value: 'São' },
    });
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
    fireEvent.mouseDown(screen.getByRole('option'));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByText('Indisponível')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /tentar novamente/i }));

    await waitFor(() => {
      expect(client.getWeather).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 2, name: /são paulo/i }),
      ).toBeInTheDocument();
    });
  });

  it('uses geolocation when granted', async () => {
    vi.spyOn(client, 'getWeather').mockResolvedValue(SNAPSHOT);
    const getCurrentPosition = vi.fn(
      (success: PositionCallback) => {
        success({
          coords: { latitude: -23.55, longitude: -46.63 },
          timestamp: Date.now(),
        } as GeolocationPosition);
      },
    );
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    render(<WeatherPage />);
    fireEvent.click(screen.getByRole('button', { name: /usar minha localização/i }));

    await waitFor(() => {
      expect(client.getWeather).toHaveBeenCalledWith(
        { latitude: -23.55, longitude: -46.63, cityLabel: undefined },
        expect.any(Object),
      );
    });
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 2, name: /são paulo/i }),
      ).toBeInTheDocument();
    });
  });

  it('shows geolocation error message and keeps search usable', async () => {
    const getCurrentPosition = vi.fn(
      (_: PositionCallback, fail: PositionErrorCallback) => {
        fail({
          code: 1,
          message: 'denied',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError);
      },
    );
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    render(<WeatherPage />);
    fireEvent.click(screen.getByRole('button', { name: /usar minha localização/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/permissão de localização negada/i);
    expect(screen.getByLabelText(/buscar cidade/i)).toBeEnabled();
  });
});
