export interface GeocodingResult {
  readonly name: string;
  readonly country: string;
  readonly admin1?: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone?: string;
}

export interface CurrentWeather {
  readonly temperature: number;
  readonly apparentTemperature: number;
  readonly humidity: number;
  readonly windSpeed: number;
  readonly weatherCode: number;
  readonly isDay: boolean;
  readonly precipitationProbability: number;
  readonly uvIndex: number;
}

export interface DailyForecast {
  readonly date: string;
  readonly weatherCode: number;
  readonly temperatureMax: number;
  readonly temperatureMin: number;
  readonly precipitationProbability: number;
  readonly uvIndexMax: number;
}

export interface WeatherResponse {
  readonly location: {
    readonly name: string;
    readonly country: string;
    readonly region?: string;
    readonly latitude: number;
    readonly longitude: number;
    readonly timezone?: string;
  };
  readonly current: CurrentWeather;
  readonly daily: ReadonlyArray<DailyForecast>;
}
