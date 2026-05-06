import { useMemo } from "react";
import { DailyForecast } from "../types";
import { formatDayLabel, formatTemperature } from "../lib/format";
import { getConditionIcon } from "../lib/weather-conditions";

interface Props {
  daily: DailyForecast[];
}

interface RangeBounds {
  min: number;
  max: number;
}

const computeBounds = (daily: DailyForecast[]): RangeBounds => {
  const min = Math.min(...daily.map(item => item.temperatureMin));
  const max = Math.max(...daily.map(item => item.temperatureMax));
  return { min, max };
};

export const ForecastChart = ({ daily }: Props) => {
  const bounds = useMemo(() => computeBounds(daily), [daily]);
  const todayIso = new Date().toISOString().slice(0, 10);
  const range = Math.max(bounds.max - bounds.min, 1);

  return (
    <section className="rounded-3xl bg-white/15 p-5 ring-1 ring-white/20 backdrop-blur-xl">
      <h3 className="mb-4 text-xs uppercase tracking-wider text-white/70">
        Previsão de 7 dias
      </h3>
      <ul className="flex flex-col gap-3">
        {daily.map(item => {
          const isToday = item.date === todayIso;
          const Icon = getConditionIcon(item.weatherCode, true);
          const startPercent = ((item.temperatureMin - bounds.min) / range) * 100;
          const widthPercent =
            ((item.temperatureMax - item.temperatureMin) / range) * 100;

          return (
            <li
              key={item.date}
              className="grid grid-cols-[3.5rem_2.5rem_1fr_3rem_3rem] items-center gap-3 text-white"
            >
              <span className="text-sm font-medium text-white/85">
                {formatDayLabel(item.date, isToday)}
              </span>
              <Icon className="h-6 w-6 text-white/90" aria-hidden="true" />
              <div className="relative h-2 w-full rounded-full bg-white/15">
                <div
                  className="absolute top-0 h-2 rounded-full bg-gradient-to-r from-sky-300 via-amber-300 to-orange-400"
                  style={{
                    left: `${Math.max(0, Math.min(100, startPercent))}%`,
                    width: `${Math.max(8, Math.min(100, widthPercent))}%`,
                  }}
                />
              </div>
              <span className="text-right text-sm text-white/70">
                {formatTemperature(item.temperatureMin)}
              </span>
              <span className="text-right text-sm font-semibold">
                {formatTemperature(item.temperatureMax)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
