import { useMemo } from "react";
import type { DailyForecastEntry } from "../types";
import { resolveCondition } from "../lib/weather-codes";
import { formatPercentage, formatTemperature, formatWeekday } from "../lib/format";

interface SevenDayForecastProps {
  daily: DailyForecastEntry[];
  currentTemperature: number;
}

interface BarBounds {
  min: number;
  max: number;
}

const computeBounds = (entries: DailyForecastEntry[]): BarBounds => {
  if (entries.length === 0) return { min: 0, max: 1 };
  const min = Math.min(...entries.map((entry) => entry.temperatureMin));
  const max = Math.max(...entries.map((entry) => entry.temperatureMax));
  if (min === max) return { min, max: max + 1 };
  return { min, max };
};

interface BarStyle {
  marginLeft: string;
  width: string;
  indicator: number | null;
}

const computeBarStyle = (
  entry: DailyForecastEntry,
  bounds: BarBounds,
  currentTemperature: number,
  isToday: boolean,
): BarStyle => {
  const range = bounds.max - bounds.min;
  const left = ((entry.temperatureMin - bounds.min) / range) * 100;
  const width = ((entry.temperatureMax - entry.temperatureMin) / range) * 100;
  const indicator = isToday
    ? ((Math.min(Math.max(currentTemperature, entry.temperatureMin), entry.temperatureMax) - bounds.min) /
        range) *
      100
    : null;
  return {
    marginLeft: `${left}%`,
    width: `${Math.max(width, 4)}%`,
    indicator,
  };
};

export const SevenDayForecast = ({ daily, currentTemperature }: SevenDayForecastProps) => {
  const bounds = useMemo(() => computeBounds(daily), [daily]);
  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);

  if (daily.length === 0) return null;

  return (
    <section
      aria-label="7-day forecast"
      className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl sm:p-6"
    >
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
          7-day forecast
        </h2>
      </header>
      <ol className="divide-y divide-white/10">
        {daily.map((entry) => {
          const isToday = entry.date === todayKey;
          const condition = resolveCondition(entry.weatherCode, true);
          const ConditionIcon = condition.icon;
          const style = computeBarStyle(entry, bounds, currentTemperature, isToday);

          return (
            <li
              key={entry.date}
              className="grid grid-cols-[64px,32px,minmax(0,1fr),120px] items-center gap-3 py-2.5 text-sm text-white sm:grid-cols-[80px,40px,minmax(0,1fr),140px] sm:gap-4"
            >
              <span className="font-medium">{formatWeekday(entry.date)}</span>
              <span className="flex items-center justify-center gap-1 text-white/80" aria-label={condition.label}>
                <ConditionIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="relative flex items-center">
                <span className="mr-2 w-9 text-right text-xs text-white/65 sm:text-sm">
                  {formatTemperature(entry.temperatureMin)}
                </span>
                <div className="relative flex-1">
                  <div className="h-1.5 w-full rounded-full bg-white/15" aria-hidden="true" />
                  <div
                    className="absolute inset-y-0 h-1.5 rounded-full bg-gradient-to-r from-sky-300 via-amber-300 to-rose-400"
                    style={{ marginLeft: style.marginLeft, width: style.width }}
                    aria-hidden="true"
                  />
                  {style.indicator !== null ? (
                    <div
                      className="absolute -top-1 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-white shadow"
                      style={{ left: `${style.indicator}%` }}
                      aria-label="Current temperature"
                    />
                  ) : null}
                </div>
                <span className="ml-2 w-9 text-xs text-white sm:text-sm">
                  {formatTemperature(entry.temperatureMax)}
                </span>
              </div>
              <span className="justify-self-end text-xs text-white/65">
                {entry.precipitationProbabilityMax > 0
                  ? `Rain ${formatPercentage(entry.precipitationProbabilityMax)}`
                  : "Dry"}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
