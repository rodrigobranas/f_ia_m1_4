import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;
const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

type WeatherCategory = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';

type OpenMeteoGeocodingResult = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
};

type OpenMeteoGeocodingResponse = {
  results?: OpenMeteoGeocodingResult[];
};

type OpenMeteoForecastResponse = {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    uv_index: number[];
    precipitation_probability: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    uv_index_max: number[];
    precipitation_probability_max: number[];
  };
};

const weatherCodeMap: Record<number, { text: string; icon: string; category: WeatherCategory }> = {
  0: { text: 'Ceu limpo', icon: 'sun', category: 'clear' },
  1: { text: 'Principalmente limpo', icon: 'sun', category: 'clear' },
  2: { text: 'Parcialmente nublado', icon: 'cloud-sun', category: 'cloudy' },
  3: { text: 'Nublado', icon: 'cloud', category: 'cloudy' },
  45: { text: 'Neblina', icon: 'cloud-fog', category: 'fog' },
  48: { text: 'Neblina com geada', icon: 'cloud-fog', category: 'fog' },
  51: { text: 'Garoa leve', icon: 'cloud-drizzle', category: 'rain' },
  53: { text: 'Garoa moderada', icon: 'cloud-drizzle', category: 'rain' },
  55: { text: 'Garoa forte', icon: 'cloud-drizzle', category: 'rain' },
  56: { text: 'Garoa congelante leve', icon: 'cloud-drizzle', category: 'rain' },
  57: { text: 'Garoa congelante forte', icon: 'cloud-drizzle', category: 'rain' },
  61: { text: 'Chuva fraca', icon: 'cloud-rain', category: 'rain' },
  63: { text: 'Chuva moderada', icon: 'cloud-rain', category: 'rain' },
  65: { text: 'Chuva forte', icon: 'cloud-rain', category: 'rain' },
  66: { text: 'Chuva congelante leve', icon: 'cloud-rain', category: 'rain' },
  67: { text: 'Chuva congelante forte', icon: 'cloud-rain', category: 'rain' },
  71: { text: 'Neve fraca', icon: 'cloud-snow', category: 'snow' },
  73: { text: 'Neve moderada', icon: 'cloud-snow', category: 'snow' },
  75: { text: 'Neve forte', icon: 'cloud-snow', category: 'snow' },
  77: { text: 'Graos de neve', icon: 'cloud-snow', category: 'snow' },
  80: { text: 'Pancadas fracas', icon: 'cloud-rain', category: 'rain' },
  81: { text: 'Pancadas moderadas', icon: 'cloud-rain', category: 'rain' },
  82: { text: 'Pancadas fortes', icon: 'cloud-rain', category: 'rain' },
  85: { text: 'Pancadas de neve fracas', icon: 'cloud-snow', category: 'snow' },
  86: { text: 'Pancadas de neve fortes', icon: 'cloud-snow', category: 'snow' },
  95: { text: 'Tempestade', icon: 'cloud-lightning', category: 'storm' },
  96: { text: 'Tempestade com granizo leve', icon: 'cloud-lightning', category: 'storm' },
  99: { text: 'Tempestade com granizo forte', icon: 'cloud-lightning', category: 'storm' },
};

function getWeatherCondition(weatherCode: number) {
  return weatherCodeMap[weatherCode] ?? { text: 'Condicao desconhecida', icon: 'cloud', category: 'cloudy' };
}

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Open-Meteo request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

function findNearestHourlyIndex(times: string[], targetTime: string): number {
  const target = new Date(targetTime).getTime();
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  times.forEach((time, index) => {
    const distance = Math.abs(new Date(time).getTime() - target);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  return nearestIndex;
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

app.get('/weather', async (req: Request, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';

  if (city.length < 2) {
    res.status(400).json({ error: 'Informe uma cidade valida com pelo menos 2 caracteres.' });
    return;
  }

  try {
    const geocodingUrl = new URL(GEOCODING_API_URL);
    geocodingUrl.searchParams.set('name', city);
    geocodingUrl.searchParams.set('count', '1');
    geocodingUrl.searchParams.set('language', 'pt');
    geocodingUrl.searchParams.set('format', 'json');

    const geocodingData = await fetchJson<OpenMeteoGeocodingResponse>(geocodingUrl);
    const location = geocodingData.results?.[0];

    if (!location) {
      res.status(404).json({ error: 'Cidade nao encontrada.' });
      return;
    }

    const weatherUrl = new URL(WEATHER_API_URL);
    weatherUrl.searchParams.set('latitude', String(location.latitude));
    weatherUrl.searchParams.set('longitude', String(location.longitude));
    weatherUrl.searchParams.set(
      'current',
      [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'precipitation',
        'weather_code',
        'wind_speed_10m',
        'is_day'
      ].join(',')
    );
    weatherUrl.searchParams.set('hourly', ['uv_index', 'precipitation_probability'].join(','));
    weatherUrl.searchParams.set(
      'daily',
      [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'uv_index_max',
        'precipitation_probability_max'
      ].join(',')
    );
    weatherUrl.searchParams.set('timezone', 'auto');
    weatherUrl.searchParams.set('forecast_days', '7');

    const forecastData = await fetchJson<OpenMeteoForecastResponse>(weatherUrl);
    const hourlyIndex = findNearestHourlyIndex(forecastData.hourly.time, forecastData.current.time);
    const currentCondition = getWeatherCondition(forecastData.current.weather_code);

    res.json({
      city: {
        name: location.name,
        region: location.admin1,
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: location.timezone
      },
      current: {
        time: forecastData.current.time,
        temperature: forecastData.current.temperature_2m,
        apparentTemperature: forecastData.current.apparent_temperature,
        humidity: forecastData.current.relative_humidity_2m,
        windSpeed: forecastData.current.wind_speed_10m,
        uvIndex: forecastData.hourly.uv_index[hourlyIndex] ?? forecastData.daily.uv_index_max[0] ?? 0,
        precipitation: forecastData.current.precipitation,
        precipitationProbability:
          forecastData.hourly.precipitation_probability[hourlyIndex] ??
          forecastData.daily.precipitation_probability_max[0] ??
          0,
        isDay: forecastData.current.is_day === 1,
        condition: currentCondition
      },
      forecast: forecastData.daily.time.map((date, index) => ({
        date,
        minTemperature: forecastData.daily.temperature_2m_min[index],
        maxTemperature: forecastData.daily.temperature_2m_max[index],
        precipitationProbability: forecastData.daily.precipitation_probability_max[index],
        uvIndex: forecastData.daily.uv_index_max[index],
        condition: getWeatherCondition(forecastData.daily.weather_code[index])
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: 'Falha ao consultar a Open-Meteo.' });
  }
});

app.use((err: Error, req: Request, res: Response, next: express.NextFunction) => {
  void req;
  void next;
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: err.message 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`⚡️[server]: Server is running at http://localhost:${PORT}`);
});
