import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SearchBox } from './search-box';
import * as client from '../api/weather-client';

const CITY_LIST = [
  {
    id: 1,
    name: 'São Paulo',
    region: 'SP',
    country: 'Brazil',
    latitude: -23.55,
    longitude: -46.63,
    timezone: 'America/Sao_Paulo',
  },
  {
    id: 2,
    name: 'São Paulo de Olivença',
    region: 'AM',
    country: 'Brazil',
    latitude: -3.37,
    longitude: -68.93,
    timezone: 'America/Manaus',
  },
];

describe('SearchBox', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(client, 'searchCities').mockResolvedValue(CITY_LIST);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders input with accessible label', () => {
    render(
      <SearchBox onSelect={() => undefined} onLocateMe={() => undefined} />,
    );
    expect(screen.getByLabelText(/buscar cidade/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /usar minha localização/i }),
    ).toBeInTheDocument();
  });

  it('shows results when typing 2+ chars and selects via Enter', async () => {
    const onSelect = vi.fn();
    render(<SearchBox onSelect={onSelect} onLocateMe={() => undefined} />);
    const input = screen.getByLabelText(/buscar cidade/i);

    fireEvent.change(input, { target: { value: 'São' } });

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('option')).toHaveLength(2);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onSelect).toHaveBeenCalledWith(CITY_LIST[1]);
  });

  it('closes the dropdown on Escape and supports ArrowUp wraparound', async () => {
    render(<SearchBox onSelect={() => undefined} onLocateMe={() => undefined} />);
    const input = screen.getByRole('combobox', { name: /buscar cidade/i });
    fireEvent.change(input, { target: { value: 'São' } });
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    const options = screen.getAllByRole('option');
    expect(options[options.length - 1]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('calls onLocateMe when geolocation button clicked', () => {
    const onLocateMe = vi.fn();
    render(<SearchBox onSelect={() => undefined} onLocateMe={onLocateMe} />);
    fireEvent.click(
      screen.getByRole('button', { name: /usar minha localização/i }),
    );
    expect(onLocateMe).toHaveBeenCalledTimes(1);
  });
});
