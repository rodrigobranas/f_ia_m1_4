import { Router } from 'express';
import { citiesController } from '../controllers/cities.controller';
import { weatherController } from '../controllers/weather.controller';

export function createApiRouter(): Router {
  const router = Router();
  router.get('/cities/search', citiesController.search);
  router.get('/weather', weatherController.getSnapshot);
  return router;
}
