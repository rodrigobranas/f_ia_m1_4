import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudHail,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  LucideIcon,
  Moon,
  Sun,
} from "lucide-react";

export type ConditionKey =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavy-rain"
  | "snow"
  | "thunderstorm"
  | "hail";

export interface ConditionMeta {
  key: ConditionKey;
  label: string;
  icon: LucideIcon;
  iconNight: LucideIcon;
}

const META: Record<ConditionKey, ConditionMeta> = {
  clear: { key: "clear", label: "Céu limpo", icon: Sun, iconNight: Moon },
  "partly-cloudy": {
    key: "partly-cloudy",
    label: "Parcialmente nublado",
    icon: CloudSun,
    iconNight: CloudMoon,
  },
  cloudy: { key: "cloudy", label: "Nublado", icon: Cloud, iconNight: Cloud },
  fog: { key: "fog", label: "Nevoeiro", icon: CloudFog, iconNight: CloudFog },
  drizzle: {
    key: "drizzle",
    label: "Garoa",
    icon: CloudDrizzle,
    iconNight: CloudDrizzle,
  },
  rain: { key: "rain", label: "Chuva", icon: CloudRain, iconNight: CloudRain },
  "heavy-rain": {
    key: "heavy-rain",
    label: "Chuva forte",
    icon: CloudRainWind,
    iconNight: CloudRainWind,
  },
  snow: { key: "snow", label: "Neve", icon: CloudSnow, iconNight: CloudSnow },
  thunderstorm: {
    key: "thunderstorm",
    label: "Tempestade",
    icon: CloudLightning,
    iconNight: CloudLightning,
  },
  hail: { key: "hail", label: "Granizo", icon: CloudHail, iconNight: CloudHail },
};

const codeMap: Record<number, ConditionKey> = {
  0: "clear",
  1: "partly-cloudy",
  2: "partly-cloudy",
  3: "cloudy",
  45: "fog",
  48: "fog",
  51: "drizzle",
  53: "drizzle",
  55: "drizzle",
  56: "drizzle",
  57: "drizzle",
  61: "rain",
  63: "rain",
  65: "heavy-rain",
  66: "rain",
  67: "heavy-rain",
  71: "snow",
  73: "snow",
  75: "snow",
  77: "snow",
  80: "rain",
  81: "rain",
  82: "heavy-rain",
  85: "snow",
  86: "snow",
  95: "thunderstorm",
  96: "hail",
  99: "hail",
};

export const getConditionKey = (weatherCode: number): ConditionKey =>
  codeMap[weatherCode] ?? "cloudy";

export const getConditionMeta = (weatherCode: number): ConditionMeta =>
  META[getConditionKey(weatherCode)];

export const getConditionIcon = (weatherCode: number, isDay: boolean): LucideIcon => {
  const meta = getConditionMeta(weatherCode);
  return isDay ? meta.icon : meta.iconNight;
};

export const getBackgroundGradient = (weatherCode: number, isDay: boolean): string => {
  if (!isDay) {
    const key = getConditionKey(weatherCode);
    if (key === "thunderstorm" || key === "hail") {
      return "from-slate-950 via-purple-950 to-indigo-950";
    }
    if (key === "rain" || key === "heavy-rain" || key === "drizzle") {
      return "from-slate-900 via-slate-800 to-blue-950";
    }
    if (key === "snow") return "from-slate-800 via-slate-700 to-blue-900";
    if (key === "fog") return "from-slate-800 via-slate-700 to-slate-900";
    return "from-indigo-950 via-slate-900 to-blue-950";
  }

  const key = getConditionKey(weatherCode);
  switch (key) {
    case "clear":
      return "from-sky-400 via-sky-500 to-indigo-600";
    case "partly-cloudy":
      return "from-sky-400 via-blue-500 to-slate-600";
    case "cloudy":
      return "from-slate-400 via-slate-500 to-slate-700";
    case "fog":
      return "from-slate-300 via-slate-400 to-slate-600";
    case "drizzle":
    case "rain":
      return "from-slate-500 via-slate-600 to-blue-800";
    case "heavy-rain":
      return "from-slate-700 via-slate-800 to-blue-900";
    case "snow":
      return "from-sky-200 via-slate-300 to-slate-500";
    case "thunderstorm":
      return "from-slate-700 via-purple-800 to-slate-900";
    case "hail":
      return "from-slate-600 via-indigo-800 to-slate-900";
    default:
      return "from-sky-500 via-blue-600 to-indigo-700";
  }
};
