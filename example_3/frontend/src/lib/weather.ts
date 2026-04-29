import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  type LucideIcon,
} from "lucide-react"

export type WeatherResponse = {
  city: {
    name: string
    country: string | null
    admin1: string | null
    latitude: number
    longitude: number
    timezone: string
  }
  current: {
    time: string
    temperature: number
    apparentTemperature: number
    humidity: number
    windSpeed: number
    uvIndex: number
    precipitationProbability: number
    weatherCode: number
    isDay: boolean
  }
  daily: Array<{
    date: string
    temperatureMin: number
    temperatureMax: number
    weatherCode: number
    precipitationProbabilityMax: number
    uvIndexMax: number
  }>
}

export type WeatherErrorResponse = {
  error: "BAD_REQUEST" | "NOT_FOUND" | "UPSTREAM" | "INTERNAL"
  message: string
}

export type WeatherCategory =
  | "clear-day"
  | "clear-night"
  | "cloudy-day"
  | "cloudy-night"
  | "overcast"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm"

const API_BASE = "http://localhost:3000"

export async function fetchWeather(city: string): Promise<WeatherResponse> {
  const url = new URL("/weather", API_BASE)
  url.searchParams.set("city", city)
  const res = await fetch(url)
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as WeatherErrorResponse | null
    const message = body?.message ?? "Falha ao consultar o clima."
    const err = new Error(message) as Error & { code?: WeatherErrorResponse["error"] }
    err.code = body?.error ?? "INTERNAL"
    throw err
  }
  return res.json()
}

export function categorize(code: number, isDay = true): WeatherCategory {
  if (code === 0) return isDay ? "clear-day" : "clear-night"
  if (code === 1 || code === 2) return isDay ? "cloudy-day" : "cloudy-night"
  if (code === 3) return "overcast"
  if (code === 45 || code === 48) return "fog"
  if ([51, 53, 55, 56, 57].includes(code)) return "drizzle"
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain"
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow"
  if ([95, 96, 99].includes(code)) return "thunderstorm"
  return "overcast"
}

export function describe(code: number): string {
  switch (code) {
    case 0:
      return "Ceu limpo"
    case 1:
      return "Predominantemente limpo"
    case 2:
      return "Parcialmente nublado"
    case 3:
      return "Encoberto"
    case 45:
    case 48:
      return "Nevoeiro"
    case 51:
      return "Garoa leve"
    case 53:
      return "Garoa"
    case 55:
      return "Garoa intensa"
    case 56:
    case 57:
      return "Garoa congelante"
    case 61:
      return "Chuva fraca"
    case 63:
      return "Chuva"
    case 65:
      return "Chuva forte"
    case 66:
    case 67:
      return "Chuva congelante"
    case 71:
      return "Neve fraca"
    case 73:
      return "Neve"
    case 75:
      return "Neve forte"
    case 77:
      return "Granulos de neve"
    case 80:
      return "Pancadas leves"
    case 81:
      return "Pancadas de chuva"
    case 82:
      return "Pancadas fortes"
    case 85:
    case 86:
      return "Pancadas de neve"
    case 95:
      return "Tempestade"
    case 96:
    case 99:
      return "Tempestade com granizo"
    default:
      return "Condicao desconhecida"
  }
}

export function iconFor(code: number, isDay = true): LucideIcon {
  const cat = categorize(code, isDay)
  switch (cat) {
    case "clear-day":
      return Sun
    case "clear-night":
      return Moon
    case "cloudy-day":
      return CloudSun
    case "cloudy-night":
    case "overcast":
      return Cloud
    case "fog":
      return CloudFog
    case "drizzle":
      return CloudDrizzle
    case "rain":
      return CloudRain
    case "snow":
      return CloudSnow
    case "thunderstorm":
      return CloudLightning
    default:
      return Cloud
  }
}

export function gradientFor(category: WeatherCategory): string {
  switch (category) {
    case "clear-day":
      return "from-sky-400 via-sky-500 to-blue-700"
    case "clear-night":
      return "from-slate-900 via-indigo-950 to-black"
    case "cloudy-day":
      return "from-sky-300 via-slate-400 to-slate-600"
    case "cloudy-night":
      return "from-slate-800 via-slate-900 to-black"
    case "overcast":
      return "from-slate-400 via-slate-500 to-slate-700"
    case "fog":
      return "from-slate-300 via-slate-400 to-slate-600"
    case "drizzle":
      return "from-slate-500 via-slate-600 to-slate-800"
    case "rain":
      return "from-slate-600 via-slate-700 to-slate-900"
    case "snow":
      return "from-slate-200 via-slate-400 to-slate-600"
    case "thunderstorm":
      return "from-slate-800 via-purple-950 to-black"
  }
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"]

export function weekdayLabel(dateIso: string, index: number): string {
  if (index === 0) return "Hoje"
  const d = new Date(`${dateIso}T00:00:00`)
  return WEEKDAYS[d.getDay()] ?? ""
}

export function formatTemp(t: number): string {
  return `${Math.round(t)}°`
}
