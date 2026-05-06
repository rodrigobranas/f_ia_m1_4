import type { CurrentWeather, DailyForecastEntry, Location } from "../types";
import { resolveCondition } from "../lib/weather-codes";
import { formatLocationLine, formatTemperature } from "../lib/format";

interface CurrentWeatherPanelProps {
  location: Location;
  current: CurrentWeather;
  today?: DailyForecastEntry;
}

export const CurrentWeatherPanel = ({ location, current, today }: CurrentWeatherPanelProps) => {
  const condition = resolveCondition(current.weatherCode, current.isDay);
  const Icon = condition.icon;

  return (
    <section
      aria-label="Current weather"
      className="flex flex-col items-center gap-3 text-center text-white"
    >
      <header className="space-y-1">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{location.name}</h1>
        <p className="text-sm text-white/75">
          {formatLocationLine(location.name, location.country, location.admin1)}
        </p>
      </header>

      <Icon className="my-1 h-20 w-20 text-white drop-shadow-lg sm:h-24 sm:w-24" aria-hidden="true" />

      <p className="text-7xl font-thin leading-none tracking-tighter sm:text-8xl">
        {formatTemperature(current.temperature)}
      </p>
      <p className="text-base font-medium text-white/85">{condition.label}</p>

      {today ? (
        <p className="text-sm text-white/75">
          H: {formatTemperature(today.temperatureMax)} · L: {formatTemperature(today.temperatureMin)}
        </p>
      ) : null}
    </section>
  );
};
