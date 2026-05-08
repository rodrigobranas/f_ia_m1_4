import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CurrentWeatherCard } from './current-weather-card';
import type { City, CurrentWeather } from '../types';

const CITY: City = {
  id: 1,
  name: 'São Paulo',
  region: 'SP',
  country: 'Brazil',
  latitude: -23.55,
  longitude: -46.63,
  timezone: 'America/Sao_Paulo',
};

const CURRENT: CurrentWeather = {
  observedAt: '2026-05-07T10:30:00',
  temperatureC: 22.7,
  feelsLikeC: 21.4,
  weatherCode: 1,
  description: 'Predominantemente limpo',
  icon: 'clear',
  windSpeedKmh: 9.2,
  humidityPercent: 64,
};

describe('CurrentWeatherCard', () => {
  it('renders all RF-09..RF-14 fields', () => {
    render(<CurrentWeatherCard city={CITY} current={CURRENT} />);

    expect(screen.getByRole('heading', { name: /são paulo/i })).toBeInTheDocument();
    expect(screen.getByText(/SP, Brazil/)).toBeInTheDocument();
    expect(screen.getByText(/23°C/)).toBeInTheDocument();
    expect(screen.getByText(/Sensação térmica de 21°C/i)).toBeInTheDocument();
    expect(screen.getByText('Predominantemente limpo')).toBeInTheDocument();
    expect(screen.getByText(/9 km\/h/)).toBeInTheDocument();
    expect(screen.getByText('64%')).toBeInTheDocument();
    expect(screen.getByText(/Atualizado em/)).toBeInTheDocument();
  });
});
