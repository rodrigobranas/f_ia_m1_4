import type { WeatherIcon } from '../types/weather';

export type WeatherCodeDescription = {
  description: string;
  icon: WeatherIcon;
};

const UNKNOWN: WeatherCodeDescription = {
  description: 'Condição desconhecida',
  icon: 'unknown',
};

const WEATHER_CODE_TABLE: Record<number, WeatherCodeDescription> = {
  0: { description: 'Céu limpo', icon: 'clear' },
  1: { description: 'Predominantemente limpo', icon: 'clear' },
  2: { description: 'Parcialmente nublado', icon: 'partly-cloudy' },
  3: { description: 'Nublado', icon: 'cloudy' },
  45: { description: 'Neblina', icon: 'fog' },
  48: { description: 'Neblina com formação de gelo', icon: 'fog' },
  51: { description: 'Chuvisco fraco', icon: 'drizzle' },
  53: { description: 'Chuvisco moderado', icon: 'drizzle' },
  55: { description: 'Chuvisco intenso', icon: 'drizzle' },
  56: { description: 'Chuvisco congelante fraco', icon: 'drizzle' },
  57: { description: 'Chuvisco congelante intenso', icon: 'drizzle' },
  61: { description: 'Chuva fraca', icon: 'rain' },
  63: { description: 'Chuva moderada', icon: 'rain' },
  65: { description: 'Chuva forte', icon: 'rain-heavy' },
  66: { description: 'Chuva congelante fraca', icon: 'rain' },
  67: { description: 'Chuva congelante forte', icon: 'rain-heavy' },
  71: { description: 'Neve fraca', icon: 'snow' },
  73: { description: 'Neve moderada', icon: 'snow' },
  75: { description: 'Neve forte', icon: 'snow' },
  77: { description: 'Granizo de neve', icon: 'snow' },
  80: { description: 'Pancadas de chuva fracas', icon: 'rain' },
  81: { description: 'Pancadas de chuva moderadas', icon: 'rain' },
  82: { description: 'Pancadas de chuva fortes', icon: 'rain-heavy' },
  85: { description: 'Pancadas de neve fracas', icon: 'snow' },
  86: { description: 'Pancadas de neve fortes', icon: 'snow' },
  95: { description: 'Trovoada', icon: 'thunderstorm' },
  96: { description: 'Trovoada com granizo fraco', icon: 'thunderstorm' },
  99: { description: 'Trovoada com granizo forte', icon: 'thunderstorm' },
};

export function mapWeatherCode(code: number): WeatherCodeDescription {
  const entry = WEATHER_CODE_TABLE[code];
  if (!entry) return UNKNOWN;
  return entry;
}
