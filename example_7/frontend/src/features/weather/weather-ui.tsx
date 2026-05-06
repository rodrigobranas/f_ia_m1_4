import {
  CloudFog,
  CloudRain,
  CloudSnow,
  CloudSun,
  Drop,
  Gauge,
  Lightning,
  List,
  MagnifyingGlass,
  Moon,
  NavigationArrow,
  Sun,
  WarningCircle,
  Wind,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'framer-motion'
import type { FormEvent, ReactNode } from 'react'
import { cn } from '../../lib/utils'
import type { ForecastDay, WeatherIcon, WeatherReport } from './types'

const ICON_WEIGHT = 'duotone'

const NAV_ITEMS = ['Produto', 'Casos de uso', 'Recursos', 'Preços', 'Pesquisa', 'Empresa'] as const

const FOOTER_GROUPS = [
  {
    title: 'Produto',
    items: ['Claude.ai', 'API', 'Console', 'Claude Code', 'Computer use'],
  },
  {
    title: 'Empresa',
    items: ['Sobre', 'Equipe', 'Carreiras', 'Imprensa', 'Pesquisa'],
  },
  {
    title: 'Recursos',
    items: ['Documentação', 'Cursos', 'Cookbook', 'Status', 'Ajuda'],
  },
  {
    title: 'Legal',
    items: ['Política de uso', 'Privacidade', 'Termos', 'Segurança', 'Confiança'],
  },
] as const

const formatTemperature = (value: number) => `${Math.round(value)}°`

const formatDecimal = (value: number, digits = 1) =>
  new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value)

const formatDay = (date: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
  })
    .format(new Date(`${date}T12:00:00`))
    .replace('.', '')

const getConditionLabel = (report: WeatherReport) => {
  const { code, theme } = report.current.condition

  if (theme === 'night') {
    return code === 0 ? 'Noite limpa' : 'Noite pouco nublada'
  }

  if (code === 0) {
    return 'Céu limpo'
  }

  if ([1, 2, 3].includes(code)) {
    return 'Parcialmente nublado'
  }

  if ([45, 48].includes(code)) {
    return 'Neblina'
  }

  if (theme === 'rain') {
    return 'Chuva'
  }

  if (theme === 'snow') {
    return 'Neve'
  }

  if (theme === 'storm') {
    return 'Tempestade'
  }

  return 'Condição variável'
}

const getWeatherIcon = (icon: WeatherIcon, size = 28, className = '') => {
  const props = { size, weight: ICON_WEIGHT, className } as const

  switch (icon) {
    case 'sun':
      return <Sun {...props} />
    case 'moon':
      return <Moon {...props} />
    case 'rain':
      return <CloudRain {...props} />
    case 'storm':
      return <Lightning {...props} />
    case 'snow':
      return <CloudSnow {...props} />
    case 'fog':
      return <CloudFog {...props} />
    case 'cloud':
      return <CloudSun {...props} />
  }
}

type SpikeMarkProps = {
  className?: string
  size?: number
}

function SpikeMark({ className, size = 18 }: SpikeMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M12 2 L13.2 9.6 L20.8 8.4 L14.4 12 L20.8 15.6 L13.2 14.4 L12 22 L10.8 14.4 L3.2 15.6 L9.6 12 L3.2 8.4 L10.8 9.6 Z" />
    </svg>
  )
}

type WeatherShellProps = {
  children: ReactNode
}

export function WeatherShell({ children }: WeatherShellProps) {
  return (
    <div className="min-h-[100dvh] bg-canvas font-sans text-ink antialiased">
      <TopNav />
      <main>{children}</main>
      <Footer />
    </div>
  )
}

function TopNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between px-md sm:px-lg">
        <a href="#" className="flex items-center gap-xs text-ink" aria-label="Claude">
          <SpikeMark size={20} />
          <span className="text-title-md text-ink">Claude</span>
        </a>

        <nav className="hidden items-center gap-lg lg:flex">
          {NAV_ITEMS.map((item) => (
            <a
              key={item}
              href="#"
              className="text-nav-link text-ink/75 transition-colors hover:text-ink"
            >
              {item}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-md lg:flex">
          <a
            href="#"
            className="text-nav-link text-ink transition-colors hover:text-primary"
          >
            Entrar
          </a>
          <a
            href="#"
            className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-button text-on-primary transition-colors hover:bg-primary-active"
          >
            Experimente o Claude
          </a>
        </div>

        <button
          type="button"
          aria-label="Abrir menu"
          className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-canvas text-ink lg:hidden"
        >
          <List size={18} weight="bold" />
        </button>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="bg-surface-dark text-on-dark-soft">
      <div className="mx-auto max-w-content px-md py-section sm:px-lg">
        <div className="flex items-center gap-xs text-on-dark">
          <SpikeMark size={20} />
          <span className="text-title-md">Anthropic</span>
        </div>

        <div className="mt-xl grid gap-xl sm:grid-cols-2 lg:grid-cols-4 lg:gap-lg">
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="font-eyebrow text-on-dark">{group.title}</p>
              <ul className="mt-md grid gap-sm">
                {group.items.map((item) => (
                  <li key={item}>
                    <a
                      href="#"
                      className="text-body-sm text-on-dark-soft transition-colors hover:text-on-dark"
                    >
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-xxl flex flex-wrap items-center justify-between gap-md border-t border-surface-dark-elevated pt-lg">
          <p className="text-body-sm text-on-dark-soft">
            © 2026 Anthropic PBC · Observatório Climático integrado a Open-Meteo
          </p>
          <p className="text-body-sm text-on-dark-soft">
            Uma demo editorial em PT-BR
          </p>
        </div>
      </div>
    </footer>
  )
}

type SearchPanelProps = {
  city: string
  isLoading: boolean
  errorMessage: string | null
  onCityChange: (city: string) => void
  onSubmit: () => void
}

export function SearchPanel({
  city,
  isLoading,
  errorMessage,
  onCityChange,
  onSubmit,
}: SearchPanelProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <section className="bg-canvas">
      <div className="mx-auto grid max-w-content gap-xl px-md py-section sm:px-lg lg:grid-cols-[7fr_5fr] lg:gap-xxl">
        <div>
          <p className="font-eyebrow text-muted">
            Observatório Urbano · Edição 01
          </p>
          <h1 className="font-display mt-md text-display-md text-ink md:text-display-lg lg:text-display-xl">
            Clima atual e previsão de 7 dias para qualquer cidade.
          </h1>
          <p className="mt-md max-w-[60ch] text-body-md text-body">
            Consulte temperatura, sensação térmica, vento, umidade, índice UV e
            chance de chuva em um painel direto, com tipografia editorial e
            superfícies calibradas para leitura tranquila.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-surface-card p-xl"
        >
          <label htmlFor="city" className="font-eyebrow text-muted">
            Cidade
          </label>
          <div className="mt-sm grid grid-cols-[1fr_auto] gap-sm">
            <input
              id="city"
              value={city}
              onChange={(event) => onCityChange(event.target.value)}
              placeholder="Curitiba"
              className="h-10 min-w-0 rounded-md border border-hairline bg-canvas px-sm text-body-md text-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              aria-describedby="city-helper city-error"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-10 items-center gap-xs rounded-md bg-primary px-5 text-button text-on-primary transition-colors hover:bg-primary-active disabled:cursor-not-allowed disabled:bg-primary-disabled disabled:text-muted"
              aria-label="Buscar clima"
            >
              {isLoading ? (
                <span className="inline-block size-3 animate-pulse rounded-full bg-on-primary" />
              ) : (
                <MagnifyingGlass size={16} weight="bold" />
              )}
              <span>{isLoading ? 'Buscando' : 'Buscar'}</span>
            </button>
          </div>
          <p id="city-helper" className="mt-sm text-body-sm text-muted">
            Dados servidos pelo backend local em integração com Open-Meteo.
          </p>
          <AnimatePresence>
            {errorMessage ? (
              <motion.p
                id="city-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-md flex items-center gap-xs rounded-md border border-semantic-error/30 bg-semantic-error/10 px-sm py-xs text-body-sm text-semantic-error"
              >
                <WarningCircle size={18} weight="duotone" />
                {errorMessage}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </form>
      </div>
    </section>
  )
}

type WeatherDashboardProps = {
  report: WeatherReport | null
  isLoading: boolean
}

export function WeatherDashboard({ report, isLoading }: WeatherDashboardProps) {
  if (isLoading) {
    return <WeatherDashboardSkeleton />
  }

  if (!report) {
    return <EmptyWeatherState />
  }

  const location = [report.city.name, report.city.region, report.city.country]
    .filter(Boolean)
    .join(' · ')
  const conditionLabel = getConditionLabel(report)
  const peakDate = report.forecast.reduce<ForecastDay | null>((peak, day) => {
    if (!peak || day.maxTemperatureCelsius > peak.maxTemperatureCelsius) {
      return day
    }
    return peak
  }, null)

  return (
    <section className="bg-canvas">
      <div className="mx-auto max-w-content px-md pb-section sm:px-lg">
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 100, damping: 22 }}
          className="overflow-hidden rounded-lg bg-surface-dark text-on-dark"
        >
          <div className="grid gap-xl p-xl sm:p-xxl lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.42fr)] lg:gap-xxl">
            <div className="relative">
              <p className="font-eyebrow text-on-dark-soft">{location}</p>

              <div className="mt-lg flex items-start gap-md">
                <span className="mt-md text-on-dark/85">
                  {getWeatherIcon(report.current.condition.icon, 36)}
                </span>
                <div>
                  <p className="font-display text-on-dark">
                    <span className="text-[88px] leading-[0.95] tracking-[-2px] tabular-nums md:text-[120px] lg:text-[140px]">
                      {Math.round(report.current.temperatureCelsius)}
                    </span>
                    <span className="ml-xxs text-display-sm text-on-dark-soft">
                      °C
                    </span>
                  </p>
                  <p className="font-display mt-xs text-display-md text-on-dark">
                    {conditionLabel}
                  </p>
                </div>
              </div>

              <div className="mt-xl grid gap-md sm:grid-cols-2">
                <div className="border-t border-surface-dark-elevated pt-md">
                  <p className="font-eyebrow text-on-dark-soft">
                    Sensação térmica
                  </p>
                  <p className="font-display mt-xs text-display-md text-on-dark">
                    {formatTemperature(report.current.apparentTemperatureCelsius)}
                  </p>
                </div>
                <div className="border-t border-surface-dark-elevated pt-md">
                  <p className="font-eyebrow text-on-dark-soft">Precipitação</p>
                  <p className="font-display mt-xs text-display-md text-on-dark">
                    {formatDecimal(report.current.precipitationMm, 1)} mm
                  </p>
                </div>
              </div>
            </div>

            <aside className="rounded-md bg-surface-dark-elevated p-lg">
              <p className="font-eyebrow text-on-dark-soft">Briefing diário</p>
              <p className="mt-xs text-title-md text-on-dark">
                Ventos a {formatDecimal(report.current.windSpeedKmh)} km/h
                {peakDate ? (
                  <>
                    . Pico semanal previsto para{' '}
                    <span className="text-accent-amber">
                      {formatDay(peakDate.date)}
                    </span>{' '}
                    em {formatTemperature(peakDate.maxTemperatureCelsius)}.
                  </>
                ) : (
                  '.'
                )}
              </p>
              <div className="mt-lg grid gap-sm">
                <SidebarRow
                  label="Período"
                  value={report.current.isDay ? 'Dia' : 'Noite'}
                />
                <SidebarRow
                  label="UV"
                  value={formatDecimal(report.current.uvIndex)}
                  accent={report.current.uvIndex >= 8}
                />
                <SidebarRow
                  label="Umidade"
                  value={`${Math.round(report.current.humidityPercent)}%`}
                />
                <SidebarRow
                  label="Fuso"
                  value={
                    report.city.timezone.split('/').pop() ?? report.city.timezone
                  }
                />
              </div>
            </aside>
          </div>

          <div className="border-t border-surface-dark-elevated px-xl pt-xl sm:px-xxl">
            <MetricGrid report={report} />
          </div>

          <div className="border-t border-surface-dark-elevated px-xl py-xl sm:px-xxl">
            <ForecastChart
              forecast={report.forecast}
              peakDate={peakDate?.date ?? null}
            />
          </div>
        </motion.article>
      </div>
    </section>
  )
}

type SidebarRowProps = {
  label: string
  value: string
  accent?: boolean
}

function SidebarRow({ label, value, accent }: SidebarRowProps) {
  return (
    <div className="flex items-baseline justify-between border-b border-surface-dark-soft pb-xs">
      <span className="font-eyebrow text-on-dark-soft">{label}</span>
      <span
        className={cn(
          'text-title-sm tabular-nums',
          accent ? 'text-accent-amber' : 'text-on-dark',
        )}
      >
        {value}
      </span>
    </div>
  )
}

type MetricGridProps = {
  report: WeatherReport
}

function MetricGrid({ report }: MetricGridProps) {
  const metrics = [
    {
      label: 'Umidade',
      value: `${Math.round(report.current.humidityPercent)}%`,
      icon: <Drop size={20} weight="duotone" />,
      accent: report.current.humidityPercent >= 80,
    },
    {
      label: 'Chuva',
      value: `${Math.round(report.current.precipitationProbabilityPercent)}%`,
      icon: <CloudRain size={20} weight="duotone" />,
      accent: report.current.precipitationProbabilityPercent >= 70,
    },
    {
      label: 'Vento',
      value: `${formatDecimal(report.current.windSpeedKmh)} km/h`,
      icon: <Wind size={20} weight="duotone" />,
      accent: report.current.windSpeedKmh >= 35,
    },
    {
      label: 'UV',
      value: formatDecimal(report.current.uvIndex),
      icon: <Gauge size={20} weight="duotone" />,
      accent: report.current.uvIndex >= 8,
    },
  ]

  return (
    <div>
      <div className="flex items-end justify-between gap-md">
        <div>
          <p className="font-eyebrow text-on-dark-soft">Telemetria</p>
          <h2 className="font-display mt-xs text-display-sm text-on-dark">
            Indicadores atuais
          </h2>
        </div>
      </div>

      <div className="mt-lg grid grid-cols-2 gap-px bg-surface-dark-elevated lg:grid-cols-4">
        {metrics.map((metric, index) => (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: index * 0.06,
              type: 'spring',
              stiffness: 100,
              damping: 22,
            }}
            className="flex flex-col gap-md bg-surface-dark p-lg"
          >
            <div className="flex items-center justify-between text-on-dark-soft">
              <span className="font-eyebrow">{metric.label}</span>
              <span aria-hidden>{metric.icon}</span>
            </div>
            <p
              className={cn(
                'font-display text-display-sm tabular-nums',
                metric.accent ? 'text-accent-amber' : 'text-on-dark',
              )}
            >
              {metric.value}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

type ForecastChartProps = {
  forecast: ForecastDay[]
  peakDate: string | null
}

function ForecastChart({ forecast, peakDate }: ForecastChartProps) {
  const minTemperature = Math.min(
    ...forecast.map((day) => day.minTemperatureCelsius),
  )
  const maxTemperature = Math.max(
    ...forecast.map((day) => day.maxTemperatureCelsius),
  )
  const range = Math.max(1, maxTemperature - minTemperature)

  return (
    <article>
      <div className="flex items-end justify-between gap-md">
        <div>
          <p className="font-eyebrow text-on-dark-soft">Calendário</p>
          <h2 className="font-display mt-xs text-display-sm text-on-dark">
            Próximos 7 dias
          </h2>
        </div>
        <p className="text-body-sm text-on-dark-soft">
          Amplitude {formatTemperature(minTemperature)} ·{' '}
          {formatTemperature(maxTemperature)}
        </p>
      </div>

      <div className="mt-lg">
        {forecast.map((day, index) => {
          const left =
            ((day.minTemperatureCelsius - minTemperature) / range) * 100
          const width = Math.max(
            10,
            ((day.maxTemperatureCelsius - day.minTemperatureCelsius) / range) *
              100,
          )
          const isPeak = peakDate === day.date

          return (
            <motion.div
              key={day.date}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: index * 0.04,
                type: 'spring',
                stiffness: 100,
                damping: 22,
              }}
              className="grid grid-cols-[3rem_1.5rem_1fr_5.5rem] items-center gap-md border-t border-surface-dark-elevated py-md sm:grid-cols-[4rem_2rem_1fr_7rem]"
            >
              <span
                className={cn(
                  'font-eyebrow',
                  isPeak ? 'text-accent-amber' : 'text-on-dark',
                )}
              >
                {formatDay(day.date)}
              </span>
              <span className="text-on-dark-soft">
                {getWeatherIcon(day.condition.icon, 18)}
              </span>
              <div className="relative h-2 rounded-pill bg-surface-dark-soft">
                <div
                  className={cn(
                    'absolute top-0 h-full rounded-pill',
                    isPeak ? 'bg-accent-amber' : 'bg-on-dark',
                  )}
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
              </div>
              <span
                className={cn(
                  'text-right text-body-md tabular-nums',
                  isPeak ? 'text-accent-amber' : 'text-on-dark',
                )}
              >
                <span className="text-on-dark-soft">
                  {formatTemperature(day.minTemperatureCelsius)}
                </span>
                <span className="mx-xs text-surface-dark-elevated">/</span>
                <span className={isPeak ? 'font-semibold' : 'font-medium'}>
                  {formatTemperature(day.maxTemperatureCelsius)}
                </span>
              </span>
            </motion.div>
          )
        })}
      </div>
    </article>
  )
}

function EmptyWeatherState() {
  return (
    <section className="bg-canvas">
      <div className="mx-auto grid max-w-content place-items-center px-md pb-section sm:px-lg">
        <div className="rounded-xl border border-dashed border-primary/40 bg-surface-card px-xl py-xxl text-center">
          <NavigationArrow
            size={28}
            weight="duotone"
            className="mx-auto text-primary"
          />
          <h2 className="font-display mt-md text-display-md text-ink">
            Digite uma cidade para iniciar.
          </h2>
          <p className="mx-auto mt-sm max-w-md text-body-md text-body">
            O painel será preenchido com clima atual, indicadores de telemetria
            e a previsão visual da semana.
          </p>
        </div>
      </div>
    </section>
  )
}

function WeatherDashboardSkeleton() {
  return (
    <section className="bg-canvas" aria-label="Carregando clima">
      <div className="mx-auto max-w-content px-md pb-section sm:px-lg">
        <div className="overflow-hidden rounded-lg bg-surface-dark text-on-dark">
          <div className="grid gap-xl p-xl sm:p-xxl lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.42fr)] lg:gap-xxl">
            <div>
              <div className="h-3 w-52 animate-pulse rounded-xs bg-surface-dark-elevated" />
              <div className="mt-lg h-24 w-72 max-w-full animate-pulse rounded-md bg-surface-dark-elevated" />
              <div className="mt-md h-6 w-48 animate-pulse rounded-xs bg-surface-dark-elevated" />
              <div className="mt-xl grid gap-md sm:grid-cols-2">
                {['a', 'b'].map((key) => (
                  <div
                    key={key}
                    className="border-t border-surface-dark-elevated pt-md"
                  >
                    <div className="h-3 w-24 animate-pulse rounded-xs bg-surface-dark-elevated" />
                    <div className="mt-xs h-9 w-20 animate-pulse rounded-xs bg-surface-dark-elevated" />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-md bg-surface-dark-elevated p-lg">
              <div className="h-3 w-32 animate-pulse rounded-xs bg-surface-dark-soft" />
              <div className="mt-sm h-6 w-full animate-pulse rounded-xs bg-surface-dark-soft" />
              <div className="mt-lg grid gap-sm">
                {['p', 'q', 'r', 's'].map((key) => (
                  <div
                    key={key}
                    className="flex items-center justify-between border-b border-surface-dark-soft pb-xs"
                  >
                    <div className="h-3 w-16 animate-pulse rounded-xs bg-surface-dark-soft" />
                    <div className="h-3 w-12 animate-pulse rounded-xs bg-surface-dark-soft" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-surface-dark-elevated px-xl pt-xl sm:px-xxl">
            <div className="h-3 w-24 animate-pulse rounded-xs bg-surface-dark-elevated" />
            <div className="mt-xs h-7 w-48 animate-pulse rounded-xs bg-surface-dark-elevated" />
            <div className="mt-lg grid grid-cols-2 gap-px bg-surface-dark-elevated lg:grid-cols-4">
              {['a', 'b', 'c', 'd'].map((item) => (
                <div key={item} className="bg-surface-dark p-lg">
                  <div className="h-3 w-16 animate-pulse rounded-xs bg-surface-dark-elevated" />
                  <div className="mt-md h-9 w-24 animate-pulse rounded-xs bg-surface-dark-elevated" />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-surface-dark-elevated px-xl py-xl sm:px-xxl">
            <div className="h-3 w-20 animate-pulse rounded-xs bg-surface-dark-elevated" />
            <div className="mt-xs h-7 w-44 animate-pulse rounded-xs bg-surface-dark-elevated" />
            <div className="mt-lg">
              {['o', 't', 'q', 'q2', 's', 's2', 'd'].map((item) => (
                <div
                  key={item}
                  className="grid grid-cols-[3rem_1.5rem_1fr_5.5rem] items-center gap-md border-t border-surface-dark-elevated py-md sm:grid-cols-[4rem_2rem_1fr_7rem]"
                >
                  <div className="h-3 w-12 animate-pulse rounded-xs bg-surface-dark-elevated" />
                  <div className="h-3 w-3 animate-pulse rounded-xs bg-surface-dark-elevated" />
                  <div className="h-2 animate-pulse rounded-pill bg-surface-dark-elevated" />
                  <div className="h-3 animate-pulse rounded-xs bg-surface-dark-elevated" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
