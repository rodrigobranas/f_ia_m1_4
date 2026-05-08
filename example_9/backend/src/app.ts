import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { createApiRouter } from './routes';
import { errorHandler, requestContextMiddleware } from './middleware/errorHandler';

export function createApp(): Express {
  const app: Express = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestContextMiddleware);

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1', createApiRouter());

  app.use(errorHandler);

  return app;
}
