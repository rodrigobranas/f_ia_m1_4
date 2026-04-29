import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import {
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  Loader2,
  MapPin,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

type ApiStatus = 'checking' | 'online' | 'offline'

type WeatherResponse = {
  location: {
    name: string
    region?: string
    country?: string
  }
  weather: {
    observedAt: string
    timezone: string
    timezoneAbbreviation: string
    temperature: number
    apparentTemperature: number
    humidity: number
    precipitation: number
    condition: string
    cloudCover: number
    windSpeed: number
    windDirection: number
    units: {
      temperature?: string
      apparentTemperature?: string
      humidity?: string
      precipitation?: string
      cloudCover?: string
      windSpeed?: string
      windDirection?: string
    }
  }
}

const API_BASE_URL = 'http://localhost:3000'

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')
  const [city, setCity] = useState('São Paulo')
  const [weather, setWeather] = useState<WeatherResponse | null>(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const checkApiStatus = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/health`)
        if (response.ok) {
          setApiStatus('online')
        } else {
          setApiStatus('offline')
        }
      } catch {
        setApiStatus('offline')
      }
    }

    checkApiStatus()
    const interval = setInterval(checkApiStatus, 5000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    void fetchWeather('São Paulo')
  }, [])

  const fetchWeather = async (cityName: string) => {
    const normalizedCity = cityName.trim()

    if (normalizedCity.length < 2) {
      setError('Digite uma cidade com pelo menos 2 caracteres.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/weather?city=${encodeURIComponent(normalizedCity)}`,
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error ?? 'Não foi possível carregar o clima.')
      }

      setWeather(data)
    } catch (err) {
      setWeather(null)
      setError(err instanceof Error ? err.message : 'Erro inesperado ao consultar o clima.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void fetchWeather(city)
  }

  const getStatusColor = () => {
    switch (apiStatus) {
      case 'online':
        return 'bg-green-500'
      case 'offline':
        return 'bg-red-500'
      case 'checking':
        return 'bg-yellow-500'
      default:
        return 'bg-gray-500'
    }
  }

  const formatObservedAt = (value: string) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  }

  const locationLabel = weather
    ? [weather.location.name, weather.location.region, weather.location.country]
        .filter(Boolean)
        .join(', ')
    : 'Busque uma cidade'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-4 py-10 sm:px-6">
        <section className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-8 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
                  Painel de clima
                </p>
                <h1 className="mt-2 text-4xl font-bold tracking-normal text-slate-950 sm:text-5xl">
                  Clima atual
                </h1>
              </div>

              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2">
                <div className={`h-2.5 w-2.5 rounded-full ${getStatusColor()}`}></div>
                <span className="text-xs font-medium text-slate-600">API</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="city">
                Cidade
              </label>
              <div className="relative flex-1">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="city"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="h-11 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-base outline-none transition focus:border-slate-700 focus:ring-2 focus:ring-slate-200"
                  placeholder="Digite uma cidade"
                />
              </div>
              <Button
                type="submit"
                className="h-11 bg-slate-950 px-5 text-white hover:bg-slate-800"
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="animate-spin" /> : <Search />}
                Buscar
              </Button>
            </form>

            {error && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="mt-8 rounded-lg border border-slate-200 bg-slate-900 p-6 text-white">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm font-medium">{locationLabel}</span>
                  </div>
                  <p className="mt-4 text-6xl font-bold tracking-normal">
                    {weather ? Math.round(weather.weather.temperature) : '--'}
                    <span className="text-3xl">{weather?.weather.units.temperature ?? '°C'}</span>
                  </p>
                  <p className="mt-3 text-lg font-medium text-slate-200">
                    {weather?.weather.condition ?? 'Aguardando consulta'}
                  </p>
                </div>

                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-white/10">
                  {weather?.weather.precipitation ? (
                    <CloudRain className="h-10 w-10 text-sky-200" />
                  ) : weather?.weather.cloudCover && weather.weather.cloudCover > 50 ? (
                    <Cloud className="h-10 w-10 text-slate-200" />
                  ) : (
                    <CloudSun className="h-10 w-10 text-amber-200" />
                  )}
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <WeatherMetric
                  icon={<Thermometer />}
                  label="Sensação"
                  value={weather ? Math.round(weather.weather.apparentTemperature) : '--'}
                  unit={weather?.weather.units.apparentTemperature ?? '°C'}
                />
                <WeatherMetric
                  icon={<Droplets />}
                  label="Umidade"
                  value={weather?.weather.humidity ?? '--'}
                  unit={weather?.weather.units.humidity ?? '%'}
                />
                <WeatherMetric
                  icon={<Wind />}
                  label="Vento"
                  value={weather ? Math.round(weather.weather.windSpeed) : '--'}
                  unit={weather?.weather.units.windSpeed ?? 'km/h'}
                />
                <WeatherMetric
                  icon={<CloudRain />}
                  label="Precipitação"
                  value={weather?.weather.precipitation ?? '--'}
                  unit={weather?.weather.units.precipitation ?? 'mm'}
                />
              </div>
            </div>
          </div>

          <aside className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-950">Detalhes</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <DetailRow
                label="Atualizado"
                value={weather ? formatObservedAt(weather.weather.observedAt) : '--'}
              />
              <DetailRow label="Fuso horário" value={weather?.weather.timezone ?? '--'} />
              <DetailRow
                label="Abreviação"
                value={weather?.weather.timezoneAbbreviation ?? '--'}
              />
              <DetailRow
                label="Nuvens"
                value={
                  weather
                    ? `${weather.weather.cloudCover}${weather.weather.units.cloudCover ?? '%'}`
                    : '--'
                }
              />
              <DetailRow
                label="Direção do vento"
                value={
                  weather
                    ? `${weather.weather.windDirection}${weather.weather.units.windDirection ?? '°'}`
                    : '--'
                }
              />
            </dl>
          </aside>
        </section>
      </main>
    </div>
  )
}

type WeatherMetricProps = {
  icon: ReactNode
  label: string
  value: number | string
  unit: string
}

function WeatherMetric({ icon, label, value, unit }: WeatherMetricProps) {
  return (
    <div className="rounded-md bg-white/10 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
        <span className="[&_svg]:h-4 [&_svg]:w-4">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold text-white">
        {value}
        <span className="ml-1 text-base font-medium text-slate-300">{unit}</span>
      </p>
    </div>
  )
}

type DetailRowProps = {
  label: string
  value: string
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value}</dd>
    </div>
  )
}

export default App
