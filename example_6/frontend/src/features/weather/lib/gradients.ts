import type { WeatherMood } from "./weather-codes";

const GRADIENTS: Record<WeatherMood, string> = {
  "clear-day": "from-sky-400 via-sky-500 to-blue-700",
  "clear-night": "from-slate-900 via-indigo-950 to-black",
  "partly-cloudy-day": "from-sky-400 via-blue-500 to-indigo-700",
  "partly-cloudy-night": "from-slate-800 via-slate-900 to-black",
  cloudy: "from-slate-500 via-slate-600 to-slate-800",
  fog: "from-slate-300 via-slate-500 to-slate-700",
  drizzle: "from-slate-500 via-blue-700 to-blue-900",
  rain: "from-slate-600 via-blue-800 to-indigo-950",
  snow: "from-sky-200 via-slate-400 to-slate-700",
  thunderstorm: "from-slate-700 via-purple-900 to-black",
};

export const gradientFor = (mood: WeatherMood): string => GRADIENTS[mood];
