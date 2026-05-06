import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WeatherPanel } from './weather-panel'

const successfulWeatherResponse = {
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
}

describe('WeatherPanel', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders the initial empty state', () => {
    render(<WeatherPanel />)

    expect(screen.getByText('Nenhuma cidade pesquisada ainda.')).toBeInTheDocument()
    expect(screen.getByLabelText('Cidade')).toBeInTheDocument()
  })

  it('searches weather by city and renders the result', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => successfulWeatherResponse,
    } as unknown as Response)

    render(<WeatherPanel />)

    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } })
    fireEvent.click(screen.getByRole('button', { name: /buscar clima/i }))

    expect(screen.getByRole('button', { name: /buscando/i })).toBeDisabled()

    await waitFor(() => {
      expect(screen.getByText('São Paulo, São Paulo, Brasil')).toBeInTheDocument()
    })
    expect(screen.getByText('23°C')).toBeInTheDocument()
    expect(screen.getByText('Céu limpo')).toBeInTheDocument()
  })

  it('shows a friendly error when the backend rejects the search', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Não encontramos uma cidade com esse nome.' }),
    } as unknown as Response)

    render(<WeatherPanel />)

    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'Atlantis' } })
    fireEvent.click(screen.getByRole('button', { name: /buscar clima/i }))

    await waitFor(() => {
      expect(screen.getByText('Não encontramos uma cidade com esse nome.')).toBeInTheDocument()
    })
  })
})
