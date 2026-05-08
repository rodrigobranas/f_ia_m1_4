export type WeatherIcon =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'rain-heavy'
  | 'snow'
  | 'thunderstorm'
  | 'unknown';

export type City = {
  id: number;
  name: string;
  region?: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
};

export type CurrentWeather = {
  observedAt: string;
  temperatureC: number;
  feelsLikeC: number;
  weatherCode: number;
  description: string;
  icon: WeatherIcon;
  windSpeedKmh: number;
  humidityPercent: number;
};

export type ForecastDay = {
  date: string;
  minTemperatureC: number;
  maxTemperatureC: number;
  weatherCode: number;
  description: string;
  icon: WeatherIcon;
};

export type WeatherAttribution = {
  provider: 'Open-Meteo';
  url: string;
};

export type WeatherSnapshot = {
  city: City;
  current: CurrentWeather;
  daily: ForecastDay[];
  attribution: WeatherAttribution;
};

export type ApiErrorCode =
  | 'invalid_input'
  | 'not_found'
  | 'provider_unavailable'
  | 'internal_error';

export type ApiErrorPayload = {
  error: ApiErrorCode;
  message: string;
  details?: unknown;
};

export type ApiStatus = 'idle' | 'loading' | 'success' | 'error';

export type GeolocationErrorCode =
  | 'permission_denied'
  | 'position_unavailable'
  | 'timeout'
  | 'unsupported';
