import type { ForecastDay } from '../types';
import { formatForecastDate, formatTemperature } from '../lib/format';
import { WeatherIcon } from './weather-icon';

type ForecastListProps = {
  days: ForecastDay[];
};

export function ForecastList({ days }: ForecastListProps) {
  return (
    <section
      aria-label="Previsão para os próximos dias"
      className="rounded-xl border border-hairline bg-canvas p-6"
    >
      <h3 className="font-display text-2xl text-ink">Próximos dias</h3>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((day) => (
          <li
            key={day.date}
            className="flex flex-col items-center justify-between gap-3 rounded-lg border border-hairline-soft bg-surface-soft p-4 text-center"
          >
            <time
              dateTime={day.date}
              className="text-xs font-medium uppercase tracking-wide text-muted"
            >
              {formatForecastDate(day.date)}
            </time>
            <WeatherIcon
              icon={day.icon}
              label={day.description}
              className="h-9 w-9"
            />
            <p className="text-sm text-body">{day.description}</p>
            <p className="text-sm font-medium text-ink">
              <span className="text-ink">{formatTemperature(day.maxTemperatureC)}</span>
              <span className="mx-1 text-muted-soft">/</span>
              <span className="text-muted">
                {formatTemperature(day.minTemperatureC)}
              </span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
