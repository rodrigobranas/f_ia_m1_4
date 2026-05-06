import cors from 'cors';
import dotenv from 'dotenv';
import express, { Express, NextFunction, Request, Response } from 'express';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;
const GEOCODING_BASE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const MIN_CITY_NAME_LENGTH = 2;
const MAX_CITY_NAME_LENGTH = 120;
const GEOCODING_RESULT_LIMIT = 1;
const FORECAST_DAYS = 7;

const HTTP_STATUS = {
  badRequest: 400,
  notFound: 404,
  badGateway: 502,
  internalServerError: 500,
} as const;

const WEATHER_CODE_GROUPS: Record<string, readonly number[]> = {
  nightClearOrFewClouds: [0, 1],
  partlyCloudy: [1, 2, 3],
  fog: [45, 48],
  rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
  snow: [71, 73, 75, 77, 85, 86],
  storm: [95, 96, 99],
} as const;

type WeatherTheme = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog' | 'night';
type WeatherIcon = 'sun' | 'moon' | 'cloud' | 'rain' | 'storm' | 'snow' | 'fog';

type CityResult = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
  timezone?: string;
};

type WeatherCondition = {
  code: number;
  text: string;
  icon: WeatherIcon;
  theme: WeatherTheme;
};

type ForecastDay = {
  date: string;
  minTemperatureCelsius: number;
  maxTemperatureCelsius: number;
  uvIndex: number;
  precipitationProbabilityPercent: number;
  condition: WeatherCondition;
};

type WeatherResponse = {
  city: {
    name: string;
    country: string;
    region?: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    temperatureCelsius: number;
    apparentTemperatureCelsius: number;
    humidityPercent: number;
    windSpeedKmh: number;
    uvIndex: number;
    precipitationProbabilityPercent: number;
    precipitationMm: number;
    isDay: boolean;
    condition: WeatherCondition;
  };
  forecast: ForecastDay[];
};

type GeocodingApiResponse = {
  results?: CityResult[];
};

type WeatherApiResponse = {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    is_day?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    uv_index_max?: number[];
    precipitation_probability_max?: number[];
  };
  timezone?: string;
};

type DailyWeatherSeries = NonNullable<WeatherApiResponse['daily']>;
type CurrentWeatherSeries = NonNullable<WeatherApiResponse['current']>;
type CompleteCurrentWeather = Required<CurrentWeatherSeries>;

type ForecastSeries = {
  dates: string[];
  maxTemperatures: number[];
  minTemperatures: number[];
  weatherCodes: number[];
  uvIndexes: number[];
  rainChances: number[];
};

class HttpError extends Error {
  public readonly statusCode: number;

  public constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const getNumericArray = (value: unknown): number[] =>
  Array.isArray(value) ? value.filter(isNumber) : [];

const getStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter(isString) : [];

const readJson = async <T>(url: URL, errorMessage: string): Promise<T> => {
  let response: globalThis.Response;

  try {
    response = await fetch(url);
  } catch {
    throw new HttpError(HTTP_STATUS.badGateway, errorMessage);
  }

  if (!response.ok) {
    throw new HttpError(HTTP_STATUS.badGateway, errorMessage);
  }

  return (await response.json()) as T;
};

const normalizeCityName = (city: unknown): string => {
  if (!isString(city)) {
    return '';
  }

  return city.trim().replace(/\s+/g, ' ');
};

const findCity = async (cityName: string): Promise<CityResult> => {
  const url = new URL(GEOCODING_BASE_URL);
  url.searchParams.set('name', cityName);
  url.searchParams.set('count', String(GEOCODING_RESULT_LIMIT));
  url.searchParams.set('language', 'pt');
  url.searchParams.set('format', 'json');

  const payload = await readJson<GeocodingApiResponse>(
    url,
    'Unable to request Open-Meteo geocoding.',
  );
  const city = payload.results?.[0];

  if (!city) {
    throw new HttpError(HTTP_STATUS.notFound, 'City not found.');
  }

  return city;
};

const getWeatherCondition = (code: number, isDay: boolean): WeatherCondition => {
  if (!isDay && WEATHER_CODE_GROUPS.nightClearOrFewClouds.includes(code)) {
    return { code, text: code === 0 ? 'Clear night' : 'Mostly clear night', icon: 'moon', theme: 'night' };
  }

  if (code === 0) {
    return { code, text: 'Clear sky', icon: 'sun', theme: 'clear' };
  }

  if (WEATHER_CODE_GROUPS.partlyCloudy.includes(code)) {
    return { code, text: 'Partly cloudy', icon: 'cloud', theme: 'cloudy' };
  }

  if (WEATHER_CODE_GROUPS.fog.includes(code)) {
    return { code, text: 'Fog', icon: 'fog', theme: 'fog' };
  }

  if (WEATHER_CODE_GROUPS.rain.includes(code)) {
    return { code, text: 'Rain', icon: 'rain', theme: 'rain' };
  }

  if (WEATHER_CODE_GROUPS.snow.includes(code)) {
    return { code, text: 'Snow', icon: 'snow', theme: 'snow' };
  }

  if (WEATHER_CODE_GROUPS.storm.includes(code)) {
    return { code, text: 'Thunderstorm', icon: 'storm', theme: 'storm' };
  }

  return { code, text: 'Variable conditions', icon: 'cloud', theme: 'cloudy' };
};

const getWeatherPayload = async (city: CityResult): Promise<WeatherApiResponse> => {
  const url = new URL(WEATHER_BASE_URL);
  url.searchParams.set('latitude', String(city.latitude));
  url.searchParams.set('longitude', String(city.longitude));
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
    ].join(','),
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'uv_index_max',
      'precipitation_probability_max',
    ].join(','),
  );
  url.searchParams.set('forecast_days', String(FORECAST_DAYS));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('wind_speed_unit', 'kmh');

  return readJson<WeatherApiResponse>(url, 'Unable to request Open-Meteo weather data.');
};

const extractForecastSeries = (daily: DailyWeatherSeries): ForecastSeries => ({
  dates: getStringArray(daily.time),
  maxTemperatures: getNumericArray(daily.temperature_2m_max),
  minTemperatures: getNumericArray(daily.temperature_2m_min),
  weatherCodes: getNumericArray(daily.weather_code),
  uvIndexes: getNumericArray(daily.uv_index_max),
  rainChances: getNumericArray(daily.precipitation_probability_max),
});

const calculateForecastLength = (series: ForecastSeries): number =>
  Math.min(
    FORECAST_DAYS,
    series.dates.length,
    series.maxTemperatures.length,
    series.minTemperatures.length,
    series.weatherCodes.length,
    series.uvIndexes.length,
    series.rainChances.length,
  );

const getValidCurrentWeather = (current: CurrentWeatherSeries): CompleteCurrentWeather => {
  if (
    !isNumber(current.temperature_2m) ||
    !isNumber(current.relative_humidity_2m) ||
    !isNumber(current.apparent_temperature) ||
    !isNumber(current.is_day) ||
    !isNumber(current.precipitation) ||
    !isNumber(current.weather_code) ||
    !isNumber(current.wind_speed_10m)
  ) {
    throw new HttpError(HTTP_STATUS.badGateway, 'Open-Meteo returned invalid current weather data.');
  }

  return current as CompleteCurrentWeather;
};

const buildForecast = (daily: DailyWeatherSeries): ForecastDay[] => {
  const series = extractForecastSeries(daily);
  const forecastLength = calculateForecastLength(series);

  if (forecastLength < 1) {
    throw new HttpError(HTTP_STATUS.badGateway, 'Open-Meteo returned invalid forecast data.');
  }

  return series.dates.slice(0, forecastLength).map((date, index) => ({
    date,
    minTemperatureCelsius: series.minTemperatures[index],
    maxTemperatureCelsius: series.maxTemperatures[index],
    uvIndex: series.uvIndexes[index],
    precipitationProbabilityPercent: series.rainChances[index],
    condition: getWeatherCondition(series.weatherCodes[index], true),
  }));
};

const buildCurrentWeather = (current: CurrentWeatherSeries, forecast: ForecastDay[]): WeatherResponse['current'] => {
  const validCurrent = getValidCurrentWeather(current);
  const isDay = validCurrent.is_day === 1;
  const todayForecast = forecast[0];

  return {
    temperatureCelsius: validCurrent.temperature_2m,
    apparentTemperatureCelsius: validCurrent.apparent_temperature,
    humidityPercent: validCurrent.relative_humidity_2m,
    windSpeedKmh: validCurrent.wind_speed_10m,
    uvIndex: todayForecast?.uvIndex ?? 0,
    precipitationProbabilityPercent: todayForecast?.precipitationProbabilityPercent ?? 0,
    precipitationMm: validCurrent.precipitation,
    isDay,
    condition: getWeatherCondition(validCurrent.weather_code, isDay),
  };
};

const buildWeatherResponse = (city: CityResult, payload: WeatherApiResponse): WeatherResponse => {
  if (!payload.current || !payload.daily) {
    throw new HttpError(HTTP_STATUS.badGateway, 'Open-Meteo returned incomplete weather data.');
  }

  const forecast = buildForecast(payload.daily);

  return {
    city: {
      name: city.name,
      country: city.country,
      region: city.admin1,
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: payload.timezone ?? city.timezone ?? 'auto',
    },
    current: buildCurrentWeather(payload.current, forecast),
    forecast,
  };
};

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.get('/weather', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cityName = normalizeCityName(req.query.city);

    if (cityName.length < MIN_CITY_NAME_LENGTH || cityName.length > MAX_CITY_NAME_LENGTH) {
      throw new HttpError(HTTP_STATUS.badRequest, 'Provide a valid city with at least 2 characters.');
    }

    const city = await findCity(cityName);
    const weatherPayload = await getWeatherPayload(city);

    res.json(buildWeatherResponse(city, weatherPayload));
  } catch (error) {
    next(error);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  const statusCode = err instanceof HttpError ? err.statusCode : HTTP_STATUS.internalServerError;
  const message = statusCode === HTTP_STATUS.internalServerError ? 'Internal server error.' : err.message;

  if (statusCode === HTTP_STATUS.internalServerError) {
    console.error(err.stack);
  }

  res.status(statusCode).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`[server]: Server is running at http://localhost:${PORT}`);
});
