import type { WeatherReport } from './types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

type WeatherApiErrorBody = {
  error?: string
}

export class WeatherApiError extends Error {
  public readonly statusCode: number

  public constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

const readErrorMessage = async (response: Response): Promise<string> => {
  if (response.status === 400) {
    return 'Informe uma cidade valida com pelo menos 2 caracteres.'
  }

  if (response.status === 404) {
    return 'Cidade nao encontrada.'
  }

  if (response.status === 502) {
    return 'A integracao climatica esta indisponivel agora.'
  }

  try {
    const body = (await response.json()) as WeatherApiErrorBody

    return body.error ?? 'Nao foi possivel consultar o clima agora.'
  } catch {
    return 'Nao foi possivel consultar o clima agora.'
  }
}

export const fetchWeatherReport = async (city: string): Promise<WeatherReport> => {
  const url = new URL('/weather', API_BASE_URL)
  url.searchParams.set('city', city)

  const response = await fetch(url)

  if (!response.ok) {
    throw new WeatherApiError(response.status, await readErrorMessage(response))
  }

  return (await response.json()) as WeatherReport
}
