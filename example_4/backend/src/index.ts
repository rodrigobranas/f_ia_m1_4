import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Tipos para a API Open-Meteo
interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  feature_code?: string;
  country_code?: string;
  admin1_id?: number;
  admin2_id?: number;
  timezone?: string;
  country?: string;
  admin1?: string;
  admin2?: string;
}

interface GeocodingResponse {
  results?: GeocodingResult[];
  generationtime_ms: number;
}

interface WeatherData {
  latitude: number;
  longitude: number;
  current_weather: {
    temperature: number;
    windspeed: number;
    winddirection: number;
    weathercode: number;
    is_day: number;
    time: string;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    uv_index: number[];
    weathercode: number[];
  };
  daily: {
    time: string[];
    weathercode: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
}

interface WeatherResponse {
  city: {
    name: string;
    country?: string;
    region?: string;
    latitude: number;
    longitude: number;
  };
  current: {
    temperature: number;
    weatherCode: number;
    weatherCondition: string;
    isDay: boolean;
    windSpeed: number;
    uvIndex: number;
    feelsLike: number;
    humidity: number;
    precipitationProbability: number;
  };
  daily: Array<{
    date: string;
    minTemp: number;
    maxTemp: number;
    weatherCode: number;
    weatherCondition: string;
  }>;
}

// Mapeamento de códigos de tempo da Open-Meteo
const weatherCodeMap: Record<number, { condition: string; icon: string }> = {
  0: { condition: 'Céu limpo', icon: 'sun' },
  1: { condition: 'Principalmente limpo', icon: 'sun-dim' },
  2: { condition: 'Parcialmente nublado', icon: 'cloud-sun' },
  3: { condition: 'Nublado', icon: 'cloud' },
  45: { condition: 'Nevoeiro', icon: 'fog' },
  48: { condition: 'Nevoeiro com depósito', icon: 'fog' },
  51: { condition: 'Chuvisco leve', icon: 'cloud-drizzle' },
  53: { condition: 'Chuvisco moderado', icon: 'cloud-drizzle' },
  55: { condition: 'Chuvisco intenso', icon: 'cloud-drizzle' },
  56: { condition: 'Chuvisco gelado leve', icon: 'cloud-snow' },
  57: { condition: 'Chuvisco gelado intenso', icon: 'cloud-snow' },
  61: { condition: 'Chuva leve', icon: 'cloud-rain' },
  63: { condition: 'Chuva moderada', icon: 'cloud-rain' },
  65: { condition: 'Chuva intensa', icon: 'cloud-rain' },
  66: { condition: 'Chuva gelada leve', icon: 'cloud-snow' },
  67: { condition: 'Chuva gelada intensa', icon: 'cloud-snow' },
  71: { condition: 'Neve leve', icon: 'snowflake' },
  73: { condition: 'Neve moderada', icon: 'snowflake' },
  75: { condition: 'Neve intensa', icon: 'snowflake' },
  77: { condition: 'Grãos de neve', icon: 'snowflake' },
  80: { condition: 'Chuva fraca intermitente', icon: 'cloud-rain' },
  81: { condition: 'Chuva moderada intermitente', icon: 'cloud-rain' },
  82: { condition: 'Chuva forte intermitente', icon: 'cloud-rain' },
  85: { condition: 'Chuva de neve leve', icon: 'cloud-snow' },
  86: { condition: 'Chuva de neve forte', icon: 'cloud-snow' },
  95: { condition: 'Trovoada', icon: 'cloud-lightning' },
  96: { condition: 'Trovoada com granizo leve', icon: 'cloud-lightning' },
  99: { condition: 'Trovoada com granizo forte', icon: 'cloud-lightning' },
};

function getWeatherCondition(code: number): { condition: string; icon: string } {
  return weatherCodeMap[code] || { condition: 'Desconhecido', icon: 'help-circle' };
}

app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Endpoint para buscar clima por cidade
app.get('/weather', async (req: Request, res: Response) => {
  try {
    const { city } = req.query;

    if (!city || typeof city !== 'string' || city.trim() === '') {
      return res.status(400).json({ 
        error: 'Cidade não informada ou inválida',
        code: 'CITY_REQUIRED'
      });
    }

    // 1. Buscar coordenadas da cidade usando Geocoding API
    const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1&language=pt&format=json`;
    
    const geocodingResponse = await fetch(geocodingUrl);
    if (!geocodingResponse.ok) {
      throw new Error('Falha na integração com Open-Meteo Geocoding');
    }

    const geocodingData: GeocodingResponse = await geocodingResponse.json();

    if (!geocodingData.results || geocodingData.results.length === 0) {
      return res.status(404).json({ 
        error: 'Cidade não encontrada',
        code: 'CITY_NOT_FOUND'
      });
    }

    const location = geocodingData.results[0];

    // 2. Buscar dados climáticos usando Weather API
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,uv_index,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=8`;

    const weatherResponse = await fetch(weatherUrl);
    if (!weatherResponse.ok) {
      throw new Error('Falha na integração com Open-Meteo Weather API');
    }

    const weatherData: WeatherData = await weatherResponse.json();

    // 3. Extrair dados atuais (do horário mais próximo)
    const currentHour = new Date().getHours();
    const hourlyIndex = weatherData.hourly.time.findIndex(t => {
      const hour = new Date(t).getHours();
      return hour === currentHour;
    });

    const currentWeatherInfo = getWeatherCondition(weatherData.current_weather.weathercode);

    // 4. Formatar resposta
    const response: WeatherResponse = {
      city: {
        name: location.name,
        country: location.country,
        region: location.admin1,
        latitude: location.latitude,
        longitude: location.longitude,
      },
      current: {
        temperature: weatherData.current_weather.temperature,
        weatherCode: weatherData.current_weather.weathercode,
        weatherCondition: currentWeatherInfo.condition,
        isDay: weatherData.current_weather.is_day === 1,
        windSpeed: weatherData.current_weather.windspeed,
        uvIndex: hourlyIndex >= 0 ? weatherData.hourly.uv_index[hourlyIndex] : 0,
        feelsLike: hourlyIndex >= 0 ? weatherData.hourly.apparent_temperature[hourlyIndex] : weatherData.current_weather.temperature,
        humidity: hourlyIndex >= 0 ? weatherData.hourly.relative_humidity_2m[hourlyIndex] : 0,
        precipitationProbability: hourlyIndex >= 0 ? weatherData.hourly.precipitation_probability[hourlyIndex] : 0,
      },
      daily: weatherData.daily.time.slice(0, 7).map((date, index) => {
        const condition = getWeatherCondition(weatherData.daily.weathercode[index]);
        return {
          date,
          minTemp: weatherData.daily.temperature_2m_min[index],
          maxTemp: weatherData.daily.temperature_2m_max[index],
          weatherCode: weatherData.daily.weathercode[index],
          weatherCondition: condition.condition,
        };
      }),
    };

    res.json(response);
  } catch (error) {
    console.error('Erro ao buscar clima:', error);
    res.status(502).json({ 
      error: 'Falha na integração com serviço de clima',
      code: 'WEATHER_SERVICE_ERROR'
    });
  }
});

app.use((err: Error, req: Request, res: Response, next: any) => {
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