import { FormEvent, ReactNode, useMemo, useState } from 'react'
import { CloudSun, Droplets, MapPin, Search, Thermometer, Wind } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWeatherSearch } from '../hooks/use-weather-search'
import type { CurrentWeatherResponse, WeatherMeasurement } from '../types/weather'

const formatMeasurement = (measurement: WeatherMeasurement) =>
  `${Math.round(measurement.value)}${measurement.unit}`

const formatLocation = (weather: CurrentWeatherResponse) =>
  [weather.location.name, weather.location.admin1, weather.location.country].filter(Boolean).join(', ')

const formatObservationTime = (time: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(time))

const WeatherMetric = ({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) => (
  <div className="rounded-md border border-border bg-card px-4 py-3">
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      {icon}
      <span>{label}</span>
    </div>
    <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
  </div>
)

export const WeatherPanel = () => {
  const [city, setCity] = useState('')
  const { errorMessage, isLoading, searchWeather, status, weather } = useWeatherSearch()

  const locationLabel = useMemo(() => (weather ? formatLocation(weather) : ''), [weather])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    searchWeather(city)
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-primary">Clima atual</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
            Consulte as condições de uma cidade em tempo real.
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            Digite uma cidade para ver temperatura, sensação térmica, umidade e vento usando dados da Open-Meteo.
          </p>
        </div>

        <form
          className="flex flex-col gap-3 rounded-md border border-border bg-card p-3 sm:flex-row"
          onSubmit={handleSubmit}
        >
          <label className="sr-only" htmlFor="city">
            Cidade
          </label>
          <div className="relative flex-1">
            <MapPin
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              className="h-11 w-full rounded-md border border-input bg-background pl-10 pr-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              id="city"
              onChange={(event) => setCity(event.target.value)}
              placeholder="Ex.: São Paulo"
              type="search"
              value={city}
            />
          </div>
          <Button className="h-11 cursor-pointer" disabled={isLoading} type="submit">
            <Search aria-hidden="true" />
            {isLoading ? 'Buscando...' : 'Buscar clima'}
          </Button>
        </form>

        {status === 'idle' && (
          <div className="rounded-md border border-dashed border-border bg-secondary/40 p-6 text-muted-foreground">
            Nenhuma cidade pesquisada ainda.
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        {weather && (
          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            <article className="rounded-md border border-border bg-card p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin aria-hidden="true" className="size-4" />
                    <span>{locationLabel}</span>
                  </div>
                  <p className="mt-4 text-7xl font-semibold leading-none text-foreground">
                    {formatMeasurement(weather.current.temperature)}
                  </p>
                  <p className="mt-3 text-xl font-medium text-foreground">{weather.current.weatherDescription}</p>
                </div>
                <div className="flex size-16 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <CloudSun aria-hidden="true" className="size-8" />
                </div>
              </div>
              <p className="mt-6 text-sm text-muted-foreground">
                Atualizado em {formatObservationTime(weather.current.time)} no fuso {weather.location.timezone}.
              </p>
            </article>

            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              <WeatherMetric
                icon={<Thermometer aria-hidden="true" className="size-4" />}
                label="Sensação"
                value={formatMeasurement(weather.current.apparentTemperature)}
              />
              <WeatherMetric
                icon={<Droplets aria-hidden="true" className="size-4" />}
                label="Umidade"
                value={formatMeasurement(weather.current.relativeHumidity)}
              />
              <WeatherMetric
                icon={<Wind aria-hidden="true" className="size-4" />}
                label="Vento"
                value={`${weather.current.windSpeed.value.toFixed(1)} ${weather.current.windSpeed.unit}`}
              />
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
