export type WeatherTheme = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog' | 'night'

export type WeatherIcon = 'sun' | 'moon' | 'cloud' | 'rain' | 'storm' | 'snow' | 'fog'

export type WeatherCondition = {
  code: number
  text: string
  icon: WeatherIcon
  theme: WeatherTheme
}

export type ForecastDay = {
  date: string
  minTemperatureCelsius: number
  maxTemperatureCelsius: number
  uvIndex: number
  precipitationProbabilityPercent: number
  condition: WeatherCondition
}

export type WeatherReport = {
  city: {
    name: string
    country: string
    region?: string
    latitude: number
    longitude: number
    timezone: string
  }
  current: {
    temperatureCelsius: number
    apparentTemperatureCelsius: number
    humidityPercent: number
    windSpeedKmh: number
    uvIndex: number
    precipitationProbabilityPercent: number
    precipitationMm: number
    isDay: boolean
    condition: WeatherCondition
  }
  forecast: ForecastDay[]
}
