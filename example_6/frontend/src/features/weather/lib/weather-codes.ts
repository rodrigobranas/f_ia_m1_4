import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
  type LucideIcon,
} from "lucide-react";

export type WeatherMood =
  | "clear-day"
  | "clear-night"
  | "partly-cloudy-day"
  | "partly-cloudy-night"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm";

export interface WeatherCondition {
  mood: WeatherMood;
  label: string;
  icon: LucideIcon;
}

interface BaseCondition {
  label: string;
  dayMood: WeatherMood;
  nightMood?: WeatherMood;
  dayIcon: LucideIcon;
  nightIcon?: LucideIcon;
}

const CODE_MAP: Record<number, BaseCondition> = {
  0: { label: "Clear sky", dayMood: "clear-day", nightMood: "clear-night", dayIcon: Sun, nightIcon: Moon },
  1: { label: "Mainly clear", dayMood: "clear-day", nightMood: "clear-night", dayIcon: Sun, nightIcon: Moon },
  2: { label: "Partly cloudy", dayMood: "partly-cloudy-day", nightMood: "partly-cloudy-night", dayIcon: CloudSun, nightIcon: Cloud },
  3: { label: "Overcast", dayMood: "cloudy", dayIcon: Cloud },
  45: { label: "Fog", dayMood: "fog", dayIcon: CloudFog },
  48: { label: "Rime fog", dayMood: "fog", dayIcon: CloudFog },
  51: { label: "Light drizzle", dayMood: "drizzle", dayIcon: CloudDrizzle },
  53: { label: "Drizzle", dayMood: "drizzle", dayIcon: CloudDrizzle },
  55: { label: "Heavy drizzle", dayMood: "drizzle", dayIcon: CloudDrizzle },
  56: { label: "Freezing drizzle", dayMood: "drizzle", dayIcon: CloudDrizzle },
  57: { label: "Freezing drizzle", dayMood: "drizzle", dayIcon: CloudDrizzle },
  61: { label: "Light rain", dayMood: "rain", dayIcon: CloudRain },
  63: { label: "Rain", dayMood: "rain", dayIcon: CloudRain },
  65: { label: "Heavy rain", dayMood: "rain", dayIcon: CloudRain },
  66: { label: "Freezing rain", dayMood: "rain", dayIcon: CloudRain },
  67: { label: "Freezing rain", dayMood: "rain", dayIcon: CloudRain },
  71: { label: "Light snow", dayMood: "snow", dayIcon: CloudSnow },
  73: { label: "Snow", dayMood: "snow", dayIcon: CloudSnow },
  75: { label: "Heavy snow", dayMood: "snow", dayIcon: CloudSnow },
  77: { label: "Snow grains", dayMood: "snow", dayIcon: Snowflake },
  80: { label: "Rain showers", dayMood: "rain", dayIcon: CloudRain },
  81: { label: "Rain showers", dayMood: "rain", dayIcon: CloudRain },
  82: { label: "Violent showers", dayMood: "rain", dayIcon: CloudRain },
  85: { label: "Snow showers", dayMood: "snow", dayIcon: CloudSnow },
  86: { label: "Snow showers", dayMood: "snow", dayIcon: CloudSnow },
  95: { label: "Thunderstorm", dayMood: "thunderstorm", dayIcon: CloudLightning },
  96: { label: "Thunderstorm with hail", dayMood: "thunderstorm", dayIcon: CloudLightning },
  99: { label: "Severe thunderstorm", dayMood: "thunderstorm", dayIcon: CloudLightning },
};

const FALLBACK: BaseCondition = {
  label: "Unknown",
  dayMood: "cloudy",
  dayIcon: Cloud,
};

export const resolveCondition = (code: number, isDay: boolean): WeatherCondition => {
  const base = CODE_MAP[code] ?? FALLBACK;
  const useNight = !isDay && base.nightMood;
  return {
    mood: useNight ? base.nightMood ?? base.dayMood : base.dayMood,
    label: base.label,
    icon: useNight ? base.nightIcon ?? base.dayIcon : base.dayIcon,
  };
};
