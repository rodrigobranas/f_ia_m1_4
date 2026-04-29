import { FormEvent, useMemo, useState } from 'react'
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Gauge,
  Loader2,
  MapPin,
  Search,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react'

type WeatherCategory = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog'

type WeatherCondition = {
  text: string
  icon: string
  category: WeatherCategory
}

type WeatherResponse = {
  city: {
    name: string
    region?: string
    country?: string
    latitude: number
    longitude: number
    timezone?: string
  }
  current: {
    time: string
    temperature: number
    apparentTemperature: number
    humidity: number
    windSpeed: number
    uvIndex: number
    precipitation: number
    precipitationProbability: number
    isDay: boolean
    condition: WeatherCondition
  }
  forecast: Array<{
    date: string
    minTemperature: number
    maxTemperature: number
    precipitationProbability: number
    uvIndex: number
    condition: WeatherCondition
  }>
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const gradients: Record<WeatherCategory | 'night', string> = {
  clear: 'from-sky-400 via-blue-500 to-amber-300',
  cloudy: 'from-slate-500 via-slate-600 to-sky-700',
  rain: 'from-cyan-900 via-slate-800 to-blue-950',
  storm: 'from-zinc-950 via-indigo-950 to-slate-800',
  snow: 'from-cyan-200 via-sky-300 to-slate-500',
  fog: 'from-slate-400 via-gray-500 to-slate-700',
  night: 'from-slate-950 via-indigo-950 to-sky-950',
}

const iconMap = {
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  'cloud-fog': CloudFog,
  'cloud-drizzle': CloudDrizzle,
  'cloud-rain': CloudRain,
  'cloud-snow': CloudSnow,
  'cloud-lightning': CloudLightning,
}

function formatTemperature(value: number) {
  return `${Math.round(value)}°`
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit' }).format(new Date(`${date}T12:00:00`))
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Wind
  label: string
  value: string
  detail?: string
}) {
  return (
    <div className="rounded-lg border border-white/20 bg-white/15 p-4 text-white shadow-lg shadow-black/10 backdrop-blur-xl">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <div className="mt-3 text-2xl font-semibold">{value}</div>
      {detail && <div className="mt-1 text-sm text-white/70">{detail}</div>}
    </div>
  )
}

function App() {
  const [city, setCity] = useState('Sao Paulo')
  const [weather, setWeather] = useState<WeatherResponse | null>(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const forecastRange = useMemo(() => {
    if (!weather) {
      return { min: 0, max: 1 }
    }

    const temperatures = weather.forecast.flatMap((day) => [day.minTemperature, day.maxTemperature])
    return {
      min: Math.floor(Math.min(...temperatures)),
      max: Math.ceil(Math.max(...temperatures)),
    }
  }, [weather])

  const background = weather
    ? weather.current.isDay
      ? gradients[weather.current.condition.category]
      : gradients.night
    : gradients.clear

  const CurrentIcon = weather ? iconMap[weather.current.condition.icon as keyof typeof iconMap] ?? Cloud : CloudSun

  async function searchWeather(nextCity: string) {
    const trimmedCity = nextCity.trim()

    if (trimmedCity.length < 2) {
      setError('Digite uma cidade com pelo menos 2 caracteres.')
      setWeather(null)
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/weather?city=${encodeURIComponent(trimmedCity)}`)
      const body = await response.json()

      if (!response.ok) {
        throw new Error(body.error ?? 'Nao foi possivel consultar o clima.')
      }

      setWeather(body)
    } catch (err) {
      setWeather(null)
      setError(err instanceof Error ? err.message : 'Nao foi possivel consultar o clima.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void searchWeather(city)
  }

  return (
    <main className={`min-h-screen bg-gradient-to-br ${background} px-4 py-5 text-white transition-colors duration-500 sm:px-6 lg:px-8`}>
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] w-full max-w-6xl flex-col gap-6">
        <form onSubmit={handleSubmit} className="flex w-full items-center gap-2 rounded-lg border border-white/25 bg-white/15 p-2 shadow-2xl shadow-black/10 backdrop-blur-xl">
          <Search className="ml-2 h-5 w-5 text-white/70" />
          <input
            aria-label="Cidade"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Buscar cidade"
            className="min-w-0 flex-1 bg-transparent px-1 py-3 text-base font-medium text-white outline-none placeholder:text-white/60"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-900 transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Buscar
          </button>
        </form>

        {error && (
          <div className="rounded-lg border border-red-200/40 bg-red-950/30 px-4 py-3 text-sm font-medium text-red-50 backdrop-blur-xl">
            {error}
          </div>
        )}

        {!weather && !isLoading && !error && (
          <section className="flex flex-1 items-center justify-center text-center">
            <div>
              <CloudSun className="mx-auto h-20 w-20 text-white/80" />
              <h1 className="mt-6 text-4xl font-semibold tracking-normal sm:text-6xl">Painel de clima</h1>
              <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-white/75">
                Digite uma cidade para ver clima atual, indice UV, vento, umidade e a previsao dos proximos 7 dias.
              </p>
            </div>
          </section>
        )}

        {isLoading && (
          <section className="flex flex-1 items-center justify-center">
            <div className="flex items-center gap-3 rounded-lg bg-white/15 px-5 py-4 font-medium backdrop-blur-xl">
              <Loader2 className="h-5 w-5 animate-spin" />
              Consultando Open-Meteo...
            </div>
          </section>
        )}

        {weather && !isLoading && (
          <section className="grid flex-1 gap-5 lg:grid-cols-[1.05fr_1fr]">
            <div className="flex flex-col justify-between rounded-lg border border-white/20 bg-white/15 p-6 shadow-2xl shadow-black/10 backdrop-blur-xl sm:p-8">
              <div>
                <div className="flex items-center gap-2 text-white/75">
                  <MapPin className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {[weather.city.name, weather.city.region, weather.city.country].filter(Boolean).join(', ')}
                  </span>
                </div>

                <div className="mt-8 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[6rem] font-semibold leading-none tracking-normal sm:text-[8rem]">
                      {formatTemperature(weather.current.temperature)}
                    </div>
                    <div className="mt-3 text-xl font-medium text-white/90">{weather.current.condition.text}</div>
                    <div className="mt-1 text-sm text-white/70">
                      Sensacao de {formatTemperature(weather.current.apparentTemperature)}
                    </div>
                  </div>
                  <CurrentIcon className="mt-3 h-20 w-20 shrink-0 text-white drop-shadow-xl sm:h-28 sm:w-28" />
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <MetricCard icon={Wind} label="Vento" value={`${Math.round(weather.current.windSpeed)} km/h`} detail="a 10 metros" />
                <MetricCard icon={Gauge} label="UV" value={weather.current.uvIndex.toFixed(1)} detail="indice atual" />
                <MetricCard icon={Droplets} label="Umidade" value={`${Math.round(weather.current.humidity)}%`} detail="relativa do ar" />
                <MetricCard
                  icon={Umbrella}
                  label="Chuva"
                  value={`${Math.round(weather.current.precipitationProbability)}%`}
                  detail={`${weather.current.precipitation.toFixed(1)} mm agora`}
                />
              </div>
            </div>

            <div className="rounded-lg border border-white/20 bg-white/15 p-4 shadow-2xl shadow-black/10 backdrop-blur-xl sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-white/70">
                <Thermometer className="h-4 w-4" />
                Proximos 7 dias
              </div>

              <div className="mt-5 space-y-3">
                {weather.forecast.map((day) => {
                  const DayIcon = iconMap[day.condition.icon as keyof typeof iconMap] ?? Cloud
                  const fullRange = Math.max(forecastRange.max - forecastRange.min, 1)
                  const start = ((day.minTemperature - forecastRange.min) / fullRange) * 100
                  const width = Math.max(((day.maxTemperature - day.minTemperature) / fullRange) * 100, 8)

                  return (
                    <div key={day.date} className="rounded-lg bg-white/10 p-3">
                      <div className="grid grid-cols-[4.5rem_2rem_2.5rem_1fr_2.5rem] items-center gap-2 text-sm sm:grid-cols-[5.5rem_2.5rem_3rem_1fr_3rem]">
                        <span className="font-semibold capitalize text-white/90">{formatDate(day.date)}</span>
                        <DayIcon className="h-5 w-5 text-white/80" />
                        <span className="text-right text-white/65">{formatTemperature(day.minTemperature)}</span>
                        <div className="relative h-2 overflow-hidden rounded-full bg-white/20">
                          <div
                            className="absolute top-0 h-full rounded-full bg-gradient-to-r from-cyan-200 via-yellow-200 to-orange-300"
                            style={{ left: `${start}%`, width: `${width}%` }}
                          />
                        </div>
                        <span className="text-right font-semibold">{formatTemperature(day.maxTemperature)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-white/60">
                        <span>{day.condition.text}</span>
                        <span>{Math.round(day.precipitationProbability)}% chuva - UV {day.uvIndex.toFixed(1)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

export default App
