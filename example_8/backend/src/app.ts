import cors from 'cors';
import express, { ErrorRequestHandler, Express, Request, Response } from 'express';
import { mapWeatherError } from './controllers/weather-controller';
import weatherRouter from './controllers/weather-controller';
import { openApiDocument } from './openapi';

const app: Express = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_request: Request, response: Response) => {
  response.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.get('/openapi.json', (_request: Request, response: Response) => {
  response.json(openApiDocument);
});

app.use('/weather', weatherRouter);

const errorHandler: ErrorRequestHandler = (error: Error, _request, response, _next) => {
  if (mapWeatherError(error, response)) {
    return;
  }

  console.error(error.stack);
  response.status(500).json({
    error: 'Something went wrong!',
    message: error.message,
  });
};

app.use(errorHandler);

export default app;
