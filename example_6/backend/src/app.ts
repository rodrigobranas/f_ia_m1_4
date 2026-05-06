import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { handleGetWeather } from "./controllers/weather.controller";
import { handleReverseLookup } from "./controllers/location.controller";

export const createApp = (): Express => {
  const app: Express = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  app.get("/weather", (req, res, next) => {
    handleGetWeather(req, res).catch(next);
  });

  app.get("/locations/reverse", (req, res, next) => {
    handleReverseLookup(req, res).catch(next);
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ error: "INTERNAL_ERROR", message: err.message });
  });

  return app;
};
