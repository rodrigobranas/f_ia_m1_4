import type { CurrentWeatherResponse } from '../types/weather'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

interface ApiErrorResponse {
  error?: string
}

const isApiErrorResponse = (value: unknown): value is ApiErrorResponse =>
  typeof value === 'object' && value !== null && ('error' in value ? typeof value.error === 'string' : true)

const parseErrorMessage = async (response: Response): Promise<string> => {
  try {
    const data: unknown = await response.json()

    if (isApiErrorResponse(data) && data.error) {
      return data.error
    }
  } catch {
    return 'Não foi possível carregar o clima agora.'
  }

  return 'Não foi possível carregar o clima agora.'
}

export const fetchCurrentWeatherByCity = async (city: string): Promise<CurrentWeatherResponse> => {
  const url = new URL('/weather/current', API_BASE_URL)
  url.searchParams.set('city', city)

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response))
  }

  return response.json()
}
