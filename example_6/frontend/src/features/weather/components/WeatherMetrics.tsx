import type { LucideIcon } from "lucide-react";
import { CloudRain, Droplets, Sun, Thermometer, Wind } from "lucide-react";
import type { CurrentWeather } from "../types";
import { formatPercentage, formatTemperature, formatUv, formatWind } from "../lib/format";

interface MetricItem {
  label: string;
  value: string;
  icon: LucideIcon;
  caption?: string;
}

interface WeatherMetricsProps {
  current: CurrentWeather;
}

const uvCaption = (value: number): string => {
  if (value < 3) return "Low";
  if (value < 6) return "Moderate";
  if (value < 8) return "High";
  if (value < 11) return "Very high";
  return "Extreme";
};

export const WeatherMetrics = ({ current }: WeatherMetricsProps) => {
  const items: MetricItem[] = [
    {
      label: "Feels like",
      value: formatTemperature(current.apparentTemperature),
      icon: Thermometer,
    },
    {
      label: "Humidity",
      value: formatPercentage(current.humidity),
      icon: Droplets,
    },
    {
      label: "Precipitation",
      value: formatPercentage(current.precipitationProbability),
      icon: CloudRain,
      caption: "Chance",
    },
    {
      label: "Wind",
      value: formatWind(current.windSpeed),
      icon: Wind,
    },
    {
      label: "UV index",
      value: formatUv(current.uvIndex),
      icon: Sun,
      caption: uvCaption(current.uvIndex),
    },
  ];

  return (
    <section
      aria-label="Current weather indicators"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {items.map((item) => (
        <article
          key={item.label}
          className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl"
        >
          <div className="flex items-center gap-2 text-white/70">
            <item.icon className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs uppercase tracking-wide">{item.label}</span>
          </div>
          <p className="mt-3 text-2xl font-semibold text-white">{item.value}</p>
          {item.caption ? (
            <p className="mt-1 text-xs text-white/70">{item.caption}</p>
          ) : null}
        </article>
      ))}
    </section>
  );
};
