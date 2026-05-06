import { useState } from 'react'
import { fetchCurrentWeatherByCity } from '../api/weather-api'
import type { CurrentWeatherResponse } from '../types/weather'

type WeatherSearchStatus = 'idle' | 'loading' | 'success' | 'error'

export const useWeatherSearch = () => {
  const [status, setStatus] = useState<WeatherSearchStatus>('idle')
  const [weather, setWeather] = useState<CurrentWeatherResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  const searchWeather = async (city: string) => {
    const normalizedCity = city.trim()

    if (normalizedCity.length < 2) {
      setStatus('error')
      setWeather(null)
      setErrorMessage('Digite pelo menos 2 caracteres.')
      return
    }

    setStatus('loading')
    setErrorMessage('')

    try {
      const currentWeather = await fetchCurrentWeatherByCity(normalizedCity)
      setWeather(currentWeather)
      setStatus('success')
    } catch (error) {
      setWeather(null)
      setStatus('error')
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível carregar o clima agora.')
    }
  }

  return {
    errorMessage,
    isLoading: status === 'loading',
    searchWeather,
    status,
    weather,
  }
}
