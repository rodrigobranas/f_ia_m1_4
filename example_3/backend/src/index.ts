import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getWeather, WeatherError } from './weather';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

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
    const data = await getWeather(req.query.city);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof WeatherError) {
    res.status(err.status).json({ error: err.code, message: err.message });
    return;
  }
  console.error(err.stack);
  res.status(500).json({
    error: 'INTERNAL',
    message: 'Erro inesperado no servidor.'
  });
});

app.listen(PORT, () => {
  console.log(`⚡️[server]: Server is running at http://localhost:${PORT}`);
});
