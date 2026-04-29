import express, { Express, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;
const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

type GeocodingResult = {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
};

type GeocodingResponse = {
  results?: GeocodingResult[];
};

type OpenMeteoCurrentWeather = {
  time: string;
  temperature_2m: number;
  apparent_temperature: number;
  relative_humidity_2m: number;
  precipitation: number;
  weather_code: number;
  cloud_cover: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
};

type OpenMeteoWeatherResponse = {
  current: OpenMeteoCurrentWeather;
  current_units: Partial<Record<keyof OpenMeteoCurrentWeather, string>>;
  timezone: string;
  timezone_abbreviation: string;
};

type OpenMeteoError = {
  error?: boolean;
  reason?: string;
};

class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req: Request, res: Response) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

app.get('/weather', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const city = String(req.query.city ?? '').trim();

    if (city.length < 2) {
      throw new HttpError(400, 'Informe uma cidade com pelo menos 2 caracteres.');
    }

    const location = await findLocation(city);
    const weather = await fetchCurrentWeather(location);

    res.json({
      location: {
        name: location.name,
        region: location.admin1,
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: location.timezone,
      },
      weather: {
        observedAt: weather.current.time,
        timezone: weather.timezone,
        timezoneAbbreviation: weather.timezone_abbreviation,
        temperature: weather.current.temperature_2m,
        apparentTemperature: weather.current.apparent_temperature,
        humidity: weather.current.relative_humidity_2m,
        precipitation: weather.current.precipitation,
        weatherCode: weather.current.weather_code,
        condition: describeWeatherCode(weather.current.weather_code),
        cloudCover: weather.current.cloud_cover,
        windSpeed: weather.current.wind_speed_10m,
        windDirection: weather.current.wind_direction_10m,
        units: {
          temperature: weather.current_units.temperature_2m,
          apparentTemperature: weather.current_units.apparent_temperature,
          humidity: weather.current_units.relative_humidity_2m,
          precipitation: weather.current_units.precipitation,
          cloudCover: weather.current_units.cloud_cover,
          windSpeed: weather.current_units.wind_speed_10m,
          windDirection: weather.current_units.wind_direction_10m,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

async function findLocation(city: string): Promise<GeocodingResult> {
  const params = new URLSearchParams({
    name: city,
    count: '1',
    language: 'pt',
    format: 'json',
  });

  const data = await fetchJson<GeocodingResponse>(`${GEOCODING_API_URL}?${params}`);
  const location = data.results?.[0];

  if (!location) {
    throw new HttpError(404, 'Cidade não encontrada.');
  }

  return location;
}

async function fetchCurrentWeather(location: GeocodingResult): Promise<OpenMeteoWeatherResponse> {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'wind_direction_10m',
    ].join(','),
    timezone: 'auto',
  });

  return fetchJson<OpenMeteoWeatherResponse>(`${WEATHER_API_URL}?${params}`);
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  const data = (await response.json()) as T & OpenMeteoError;

  if (!response.ok) {
    throw new HttpError(response.status, data.reason ?? 'Não foi possível consultar o clima.');
  }

  return data;
}

function describeWeatherCode(code: number): string {
  const descriptions: Record<number, string> = {
    0: 'Céu limpo',
    1: 'Predominantemente limpo',
    2: 'Parcialmente nublado',
    3: 'Nublado',
    45: 'Neblina',
    48: 'Neblina com geada',
    51: 'Garoa fraca',
    53: 'Garoa moderada',
    55: 'Garoa intensa',
    56: 'Garoa congelante fraca',
    57: 'Garoa congelante intensa',
    61: 'Chuva fraca',
    63: 'Chuva moderada',
    65: 'Chuva intensa',
    66: 'Chuva congelante fraca',
    67: 'Chuva congelante intensa',
    71: 'Neve fraca',
    73: 'Neve moderada',
    75: 'Neve intensa',
    77: 'Grãos de neve',
    80: 'Pancadas de chuva fracas',
    81: 'Pancadas de chuva moderadas',
    82: 'Pancadas de chuva violentas',
    85: 'Pancadas de neve fracas',
    86: 'Pancadas de neve intensas',
    95: 'Tempestade',
    96: 'Tempestade com granizo fraco',
    99: 'Tempestade com granizo forte',
  };

  return descriptions[code] ?? 'Condição indisponível';
}

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);

  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
    });
    return;
  }

  res.status(500).json({
    error: 'Something went wrong!',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`⚡️[server]: Server is running at http://localhost:${PORT}`);
});
