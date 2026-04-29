const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export type WeatherResponse = {
  city: {
    name: string;
    country: string | null;
    admin1: string | null;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    time: string;
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    windSpeed: number;
    uvIndex: number;
    precipitationProbability: number;
    weatherCode: number;
    isDay: boolean;
  };
  daily: Array<{
    date: string;
    temperatureMin: number;
    temperatureMax: number;
    weatherCode: number;
    precipitationProbabilityMax: number;
    uvIndexMax: number;
  }>;
};

export class WeatherError extends Error {
  status: number;
  code: 'BAD_REQUEST' | 'NOT_FOUND' | 'UPSTREAM';
  constructor(status: number, code: WeatherError['code'], message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type GeocodingResult = {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
    timezone?: string;
  }>;
};

async function geocode(city: string): Promise<NonNullable<GeocodingResult['results']>[number]> {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', city);
  url.searchParams.set('count', '1');
  url.searchParams.set('language', 'pt');
  url.searchParams.set('format', 'json');

  let response: Response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new WeatherError(502, 'UPSTREAM', 'Falha ao consultar o servico de geocodificacao.');
  }
  if (!response.ok) {
    throw new WeatherError(502, 'UPSTREAM', 'Servico de geocodificacao retornou erro.');
  }
  const data = (await response.json()) as GeocodingResult;
  const first = data.results?.[0];
  if (!first) {
    throw new WeatherError(404, 'NOT_FOUND', 'Cidade nao encontrada.');
  }
  return first;
}

type ForecastResponse = {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    uv_index: number;
    precipitation_probability: number;
    weather_code: number;
    is_day: number;
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
    precipitation_probability_max: number[];
    uv_index_max: number[];
  };
};

async function forecast(latitude: number, longitude: number): Promise<ForecastResponse> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,uv_index,precipitation_probability,weather_code,is_day'
  );
  url.searchParams.set(
    'daily',
    'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,uv_index_max'
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '7');
  url.searchParams.set('wind_speed_unit', 'kmh');

  let response: Response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new WeatherError(502, 'UPSTREAM', 'Falha ao consultar o servico de previsao.');
  }
  if (!response.ok) {
    throw new WeatherError(502, 'UPSTREAM', 'Servico de previsao retornou erro.');
  }
  return (await response.json()) as ForecastResponse;
}

export async function getWeather(rawCity: unknown): Promise<WeatherResponse> {
  if (typeof rawCity !== 'string') {
    throw new WeatherError(400, 'BAD_REQUEST', 'Parametro "city" e obrigatorio.');
  }
  const city = rawCity.trim();
  if (city.length < 2) {
    throw new WeatherError(400, 'BAD_REQUEST', 'Informe um nome de cidade valido.');
  }

  const place = await geocode(city);
  const data = await forecast(place.latitude, place.longitude);

  const daily = data.daily.time.map((date, i) => ({
    date,
    temperatureMin: data.daily.temperature_2m_min[i],
    temperatureMax: data.daily.temperature_2m_max[i],
    weatherCode: data.daily.weather_code[i],
    precipitationProbabilityMax: data.daily.precipitation_probability_max[i] ?? 0,
    uvIndexMax: data.daily.uv_index_max[i] ?? 0,
  }));

  return {
    city: {
      name: place.name,
      country: place.country ?? null,
      admin1: place.admin1 ?? null,
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: data.timezone,
    },
    current: {
      time: data.current.time,
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      windSpeed: data.current.wind_speed_10m,
      uvIndex: data.current.uv_index ?? 0,
      precipitationProbability: data.current.precipitation_probability ?? 0,
      weatherCode: data.current.weather_code,
      isDay: data.current.is_day === 1,
    },
    daily,
  };
}
