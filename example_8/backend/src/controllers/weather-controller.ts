import { NextFunction, Request, Response, Router } from 'express';
import { getCurrentWeatherByCity } from '../services/weather-service';
import {
  WeatherInputError,
  WeatherLocationNotFoundError,
  WeatherProviderError,
} from '../types/weather';

const router = Router();

const getCityFromQuery = (request: Request): string => {
  const { city } = request.query;

  return typeof city === 'string' ? city : '';
};

router.get('/current', async (request: Request, response: Response, next: NextFunction) => {
  try {
    const currentWeather = await getCurrentWeatherByCity(getCityFromQuery(request));

    response.json(currentWeather);
  } catch (error) {
    next(error);
  }
});

export const mapWeatherError = (error: Error, response: Response): boolean => {
  if (error instanceof WeatherInputError) {
    response.status(400).json({ error: error.message });
    return true;
  }

  if (error instanceof WeatherLocationNotFoundError) {
    response.status(404).json({ error: error.message });
    return true;
  }

  if (error instanceof WeatherProviderError) {
    response.status(502).json({ error: error.message });
    return true;
  }

  return false;
};

export default router;
