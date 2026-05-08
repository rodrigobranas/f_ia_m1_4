import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { BadRequestError } from '../lib/httpError';
import { citySearchQuerySchema } from '../schemas/weather.schema';
import type { CitiesService } from '../services/cities.service';
import { citiesService as defaultCitiesService } from '../services/cities.service';

export function createCitiesController(service: CitiesService = defaultCitiesService) {
  return {
    async search(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const parsed = citySearchQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          next(toBadRequestError(parsed.error));
          return;
        }
        const cities = await service.search({ query: parsed.data.q, limit: parsed.data.limit });
        res.status(200).json(cities);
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

export const citiesController = createCitiesController();
