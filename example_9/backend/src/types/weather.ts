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

export type RawGeocodingResult = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code?: string;
  admin1?: string;
  timezone: string;
};

export type RawForecastResult = {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weathercode: number;
  };
  daily?: {
    time: string[];
    weathercode: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
};
