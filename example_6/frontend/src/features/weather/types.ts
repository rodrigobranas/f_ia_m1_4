export interface Location {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitationProbability: number;
  windSpeed: number;
  uvIndex: number;
  weatherCode: number;
  isDay: boolean;
  observedAt: string;
}

export interface DailyForecastEntry {
  date: string;
  temperatureMin: number;
  temperatureMax: number;
  weatherCode: number;
  precipitationProbabilityMax: number;
  uvIndexMax: number;
  windSpeedMax: number;
}

export interface WeatherResponse {
  location: Location;
  current: CurrentWeather;
  daily: DailyForecastEntry[];
}

export type WeatherErrorCode =
  | "INVALID_CITY"
  | "CITY_NOT_FOUND"
  | "WEATHER_PROVIDER_FAILURE"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export interface WeatherError {
  code: WeatherErrorCode;
  message: string;
}
