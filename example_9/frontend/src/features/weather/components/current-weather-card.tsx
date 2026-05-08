import { Droplets, Wind } from 'lucide-react';
import type { City, CurrentWeather } from '../types';
import {
  formatCityLabel,
  formatHumidity,
  formatObservedAt,
  formatTemperature,
  formatWindSpeed,
} from '../lib/format';
import { WeatherIcon } from './weather-icon';

type CurrentWeatherCardProps = {
  city: City;
  current: CurrentWeather;
};

export function CurrentWeatherCard({ city, current }: CurrentWeatherCardProps) {
  return (
    <article
      aria-label={`Clima atual em ${formatCityLabel(city)}`}
      className="rounded-xl border border-hairline bg-surface-card p-8 shadow-sm"
    >
      <header className="flex flex-col gap-1">
        <p className="text-xs font-medium uppercase tracking-[1.5px] text-muted">
          Agora
        </p>
        <h2 className="font-display text-3xl text-ink sm:text-4xl">
          {city.name}
        </h2>
        <p className="text-sm text-muted">
          {[city.region, city.country].filter(Boolean).join(', ')}
        </p>
      </header>

      <div className="mt-6 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <WeatherIcon
            icon={current.icon}
            label={current.description}
            className="h-16 w-16"
          />
          <div>
            <p
              className="font-display text-5xl text-ink sm:text-6xl"
              aria-label={`Temperatura ${formatTemperature(current.temperatureC)}`}
            >
              {formatTemperature(current.temperatureC)}
            </p>
            <p className="text-sm text-body">
              Sensação térmica de {formatTemperature(current.feelsLikeC)}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-base font-medium text-ink">{current.description}</p>
          <p className="text-xs text-muted">
            Atualizado em{' '}
            <time dateTime={current.observedAt}>
              {formatObservedAt(current.observedAt)}
            </time>
          </p>
        </div>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-hairline-soft pt-6 sm:grid-cols-2">
        <div className="flex items-center gap-3">
          <Wind aria-hidden="true" className="text-primary" size={20} />
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Vento</dt>
            <dd className="text-base font-medium text-ink">
              {formatWindSpeed(current.windSpeedKmh)}
            </dd>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Droplets aria-hidden="true" className="text-primary" size={20} />
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Umidade</dt>
            <dd className="text-base font-medium text-ink">
              {formatHumidity(current.humidityPercent)}
            </dd>
          </div>
        </div>
      </dl>
    </article>
  );
}
