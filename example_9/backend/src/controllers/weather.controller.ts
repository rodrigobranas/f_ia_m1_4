import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { BadRequestError } from '../lib/httpError';
import { weatherQuerySchema } from '../schemas/weather.schema';
import type { WeatherService } from '../services/weather.service';
import { weatherService as defaultWeatherService } from '../services/weather.service';

export function createWeatherController(service: WeatherService = defaultWeatherService) {
  return {
    async getSnapshot(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const parsed = weatherQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          next(toBadRequestError(parsed.error));
          return;
        }
        const snapshot = await service.getSnapshot({
          latitude: parsed.data.lat,
          longitude: parsed.data.lon,
          cityLabel: parsed.data.city,
        });
        res.status(200).json(snapshot);
      } catch (error) {
        next(error);
      }
    },
  };
}

function toBadRequestError(error: ZodError): BadRequestError {
  const issues = error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
  const message = issues[0]?.message ?? 'Parâmetros inválidos';
  return new BadRequestError(message, issues);
}

export const weatherController = createWeatherController();
