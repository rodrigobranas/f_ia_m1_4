import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ForecastList } from './forecast-list';
import type { ForecastDay } from '../types';

const DAYS: ForecastDay[] = Array.from({ length: 7 }, (_, index) => ({
  date: `2026-05-${String(index + 7).padStart(2, '0')}`,
  minTemperatureC: 12 + index,
  maxTemperatureC: 22 + index,
  weatherCode: 2,
  description: index % 2 === 0 ? 'Parcialmente nublado' : 'Nublado',
  icon: index % 2 === 0 ? 'partly-cloudy' : 'cloudy',
}));

describe('ForecastList', () => {
  it('renders 7 forecast items with min/max temperatures', () => {
    render(<ForecastList days={DAYS} />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(7);

    expect(screen.getAllByText(/22°C/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/12°C/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Parcialmente nublado/).length).toBeGreaterThan(0);
  });
});
