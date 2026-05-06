export interface WeatherLocation {
  name: string;
  admin1?: string;
  country: string;
  countryCode: string;
  timezone: string;
  latitude: number;
  longitude: number;
}

export interface WeatherMeasurement {
  value: number;
  unit: string;
}

export interface CurrentWeather {
  time: string;
  temperature: WeatherMeasurement;
  apparentTemperature: WeatherMeasurement;
  relativeHumidity: WeatherMeasurement;
  windSpeed: WeatherMeasurement;
  weatherCode: number;
  weatherDescription: string;
  isDay: boolean;
}

export interface CurrentWeatherResponse {
  location: WeatherLocation;
  current: CurrentWeather;
}
