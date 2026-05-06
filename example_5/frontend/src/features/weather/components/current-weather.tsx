import { Droplets, Sun, Thermometer, Umbrella, Wind } from "lucide-react";
import { CurrentWeather as CurrentWeatherData, WeatherLocation } from "../types";
import { describeUv, formatFullDate, formatTemperature } from "../lib/format";
import { getConditionIcon, getConditionMeta } from "../lib/weather-conditions";
import { MetricCard } from "./metric-card";

interface Props {
  current: CurrentWeatherData;
  location: WeatherLocation;
}

export const CurrentWeather = ({ current, location }: Props) => {
  const meta = getConditionMeta(current.weatherCode);
  const Icon = getConditionIcon(current.weatherCode, current.isDay);
  const subtitle = [location.region, location.country].filter(Boolean).join(", ");

  return (
    <section className="text-white">
      <header className="mb-6 text-center">
        <h2 className="text-3xl font-medium">{location.name}</h2>
        {subtitle ? <p className="text-sm text-white/70">{subtitle}</p> : null}
        <p className="mt-1 text-xs text-white/60">{formatFullDate(new Date())}</p>
      </header>

      <div className="flex flex-col items-center">
        <Icon className="h-24 w-24 text-white drop-shadow-lg" aria-hidden="true" />
        <div className="mt-4 text-7xl font-thin tracking-tight">
          {formatTemperature(current.temperature)}
        </div>
        <p className="mt-1 text-lg text-white/85">{meta.label}</p>
        <p className="text-sm text-white/70">
          Sensação {formatTemperature(current.apparentTemperature)}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard
          icon={Thermometer}
          label="Sensação"
          value={formatTemperature(current.apparentTemperature)}
        />
        <MetricCard
          icon={Umbrella}
          label="Chuva"
          value={`${Math.round(current.precipitationProbability)}%`}
          hint="Probabilidade hoje"
        />
        <MetricCard
          icon={Droplets}
          label="Umidade"
          value={`${Math.round(current.humidity)}%`}
        />
        <MetricCard
          icon={Wind}
          label="Vento"
          value={`${Math.round(current.windSpeed)} km/h`}
        />
        <MetricCard
          icon={Sun}
          label="Índice UV"
          value={Math.round(current.uvIndex).toString()}
          hint={describeUv(current.uvIndex)}
        />
      </div>
    </section>
  );
};
