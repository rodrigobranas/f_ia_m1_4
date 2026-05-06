export interface WeatherLocation {
  name: string;
  country: string;
  region?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
  precipitationProbability: number;
  uvIndex: number;
}

export interface DailyForecast {
  date: string;
  weatherCode: number;
  temperatureMax: number;
  temperatureMin: number;
  precipitationProbability: number;
  uvIndexMax: number;
}

export interface WeatherResponse {
  location: WeatherLocation;
  current: CurrentWeather;
  daily: DailyForecast[];
}

export type WeatherErrorCode = "invalid" | "not_found" | "provider" | "network" | "unknown";

export interface WeatherError {
  code: WeatherErrorCode;
  message: string;
}
