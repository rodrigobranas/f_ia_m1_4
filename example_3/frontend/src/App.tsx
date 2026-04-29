import { useMemo, useState, type FormEvent } from "react"
import { Droplets, Loader2, MapPin, Search, Sun, Thermometer, Umbrella, Wind } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  categorize,
  describe,
  fetchWeather,
  formatTemp,
  gradientFor,
  iconFor,
  weekdayLabel,
  type WeatherResponse,
} from "@/lib/weather"

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; data: WeatherResponse }
  | { kind: "error"; message: string; code?: string }

function App() {
  const [city, setCity] = useState("")
  const [status, setStatus] = useState<Status>({ kind: "idle" })

  const category = useMemo(() => {
    if (status.kind !== "ready") return "clear-day" as const
    return categorize(status.data.current.weatherCode, status.data.current.isDay)
  }, [status])

  const gradient = gradientFor(category)

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = city.trim()
    if (trimmed.length < 2) return
    setStatus({ kind: "loading" })
    try {
      const data = await fetchWeather(trimmed)
      setStatus({ kind: "ready", data })
    } catch (err) {
      const e = err as Error & { code?: string }
      setStatus({ kind: "error", message: e.message, code: e.code })
    }
  }

  return (
    <div
      className={`min-h-screen w-full bg-gradient-to-b ${gradient} text-white transition-colors duration-700`}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Painel de Clima</h1>
          <p className="text-sm text-white/70 sm:text-base">
            Pesquise uma cidade para ver o clima atual e a previsao dos proximos 7 dias.
          </p>
        </header>

        <form onSubmit={handleSearch} className="flex w-full items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/60" />
            <Input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Digite uma cidade..."
              aria-label="Cidade"
              className="pl-11"
              autoFocus
            />
          </div>
          <Button
            type="submit"
            disabled={status.kind === "loading" || city.trim().length < 2}
            className="h-11 rounded-full bg-white/15 px-5 text-white backdrop-blur-md hover:bg-white/25"
          >
            Buscar
          </Button>
        </form>

        <main className="flex-1">
          {status.kind === "idle" && <EmptyState />}
          {status.kind === "loading" && <LoadingState />}
          {status.kind === "error" && <ErrorState message={status.message} code={status.code} />}
          {status.kind === "ready" && <WeatherView data={status.data} />}
        </main>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-3xl border border-white/15 bg-white/5 p-8 text-center backdrop-blur-md">
      <Sun className="mb-4 size-10 text-white/70" />
      <p className="text-base text-white/80">
        Comece pesquisando uma cidade para ver as condicoes atuais.
      </p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-3xl border border-white/15 bg-white/5 p-8 text-center backdrop-blur-md">
      <Loader2 className="mb-4 size-10 animate-spin text-white/80" />
      <p className="text-base text-white/80">Carregando dados climaticos...</p>
    </div>
  )
}

function ErrorState({ message, code }: { message: string; code?: string }) {
  const title =
    code === "NOT_FOUND"
      ? "Cidade nao encontrada"
      : code === "BAD_REQUEST"
        ? "Pesquisa invalida"
        : "Nao foi possivel obter o clima"
  const detail =
    code === "NOT_FOUND"
      ? "Verifique a grafia ou tente outra cidade proxima."
      : code === "BAD_REQUEST"
        ? "Informe um nome de cidade valido."
        : message
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-3xl border border-red-300/30 bg-red-500/15 p-8 text-center backdrop-blur-md">
      <p className="mb-2 text-lg font-medium">{title}</p>
      <p className="text-sm text-white/80">{detail}</p>
    </div>
  )
}

function WeatherView({ data }: { data: WeatherResponse }) {
  return (
    <div className="flex flex-col gap-5">
      <CurrentPanel data={data} />
      <MetricsGrid data={data} />
      <DailyForecast data={data} />
    </div>
  )
}

function CurrentPanel({ data }: { data: WeatherResponse }) {
  const { city, current } = data
  const Icon = iconFor(current.weatherCode, current.isDay)
  const place = [city.name, city.admin1, city.country].filter(Boolean).join(", ")
  return (
    <section className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
      <div className="flex items-center gap-2 text-sm text-white/80">
        <MapPin className="size-4" />
        <span className="truncate">{place}</span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-4">
        <div>
          <div className="text-7xl font-extralight leading-none tracking-tight sm:text-8xl">
            {formatTemp(current.temperature)}
          </div>
          <div className="mt-2 text-base text-white/85 sm:text-lg">
            {describe(current.weatherCode)}
          </div>
          <div className="mt-1 text-sm text-white/70">
            Sensacao {formatTemp(current.apparentTemperature)}
          </div>
        </div>
        <Icon className="size-20 text-white/90 drop-shadow-lg sm:size-28" strokeWidth={1.25} />
      </div>
    </section>
  )
}

function MetricsGrid({ data }: { data: WeatherResponse }) {
  const { current } = data
  const items = [
    {
      icon: Wind,
      label: "Vento",
      value: `${Math.round(current.windSpeed)} km/h`,
    },
    {
      icon: Sun,
      label: "Indice UV",
      value: `${Math.round(current.uvIndex)}`,
    },
    {
      icon: Thermometer,
      label: "Sensacao",
      value: formatTemp(current.apparentTemperature),
    },
    {
      icon: Droplets,
      label: "Umidade",
      value: `${Math.round(current.humidity)}%`,
    },
    {
      icon: Umbrella,
      label: "Chuva",
      value: `${Math.round(current.precipitationProbability)}%`,
    },
  ]
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
      {items.map(({ icon: Icon, label, value }) => (
        <div
          key={label}
          className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
        >
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/65">
            <Icon className="size-4" />
            <span>{label}</span>
          </div>
          <div className="text-xl font-medium">{value}</div>
        </div>
      ))}
    </section>
  )
}

function DailyForecast({ data }: { data: WeatherResponse }) {
  const days = data.daily
  const globalMin = Math.min(...days.map((d) => d.temperatureMin))
  const globalMax = Math.max(...days.map((d) => d.temperatureMax))
  const range = Math.max(globalMax - globalMin, 1)

  return (
    <section className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl sm:p-6">
      <h2 className="mb-3 px-2 text-xs font-medium uppercase tracking-widest text-white/65">
        Previsao de 7 dias
      </h2>
      <ul className="flex flex-col divide-y divide-white/10">
        {days.map((d, i) => {
          const Icon = iconFor(d.weatherCode, true)
          const startPct = ((d.temperatureMin - globalMin) / range) * 100
          const widthPct = ((d.temperatureMax - d.temperatureMin) / range) * 100
          return (
            <li
              key={d.date}
              className="grid grid-cols-[64px_28px_1fr_44px] items-center gap-3 py-3 sm:grid-cols-[80px_28px_1fr_56px] sm:gap-4"
            >
              <span className="text-sm font-medium text-white/90">{weekdayLabel(d.date, i)}</span>
              <Icon
                className="size-6 text-white/85"
                strokeWidth={1.5}
                aria-label={describe(d.weatherCode)}
              />
              <div className="flex items-center gap-3">
                <span className="w-9 text-right text-sm tabular-nums text-white/65">
                  {formatTemp(d.temperatureMin)}
                </span>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="absolute inset-y-0 rounded-full bg-gradient-to-r from-cyan-300 via-amber-300 to-rose-400"
                    style={{ left: `${startPct}%`, width: `${Math.max(widthPct, 4)}%` }}
                  />
                </div>
                <span className="w-9 text-right text-sm font-medium tabular-nums">
                  {formatTemp(d.temperatureMax)}
                </span>
              </div>
              <span className="text-right text-xs text-white/60 tabular-nums">
                {Math.round(d.precipitationProbabilityMax)}%
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default App
