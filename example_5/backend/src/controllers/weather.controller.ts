import { Request, Response } from "express";
import {
  CityNotFoundError,
  InvalidCityError,
  OpenMeteoUnavailableError,
  getWeatherByCity,
  getWeatherByCoordinates,
} from "../services/weather.service";
import { WeatherResponse } from "../types/weather";

const parseNumberParam = (raw: unknown): number | null => {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

const handleError = (error: unknown, res: Response): void => {
  if (error instanceof InvalidCityError) {
    res.status(400).json({ message: error.message });
    return;
  }
  if (error instanceof CityNotFoundError) {
    res.status(404).json({ message: "City not found" });
    return;
  }
  if (error instanceof OpenMeteoUnavailableError) {
    res.status(502).json({ message: "Weather provider unavailable" });
    return;
  }
  console.error("Unexpected error in /weather:", error);
  res.status(500).json({ message: "Unexpected error" });
};

export const handleGetWeather = async (req: Request, res: Response): Promise<void> => {
  const cityParam = req.query.city;
  const latitude = parseNumberParam(req.query.latitude);
  const longitude = parseNumberParam(req.query.longitude);

  const hasCoordinates = latitude !== null && longitude !== null;
  const hasCity = typeof cityParam === "string" && cityParam.trim() !== "";

  if (!hasCity && !hasCoordinates) {
    res
      .status(400)
      .json({ message: "Query parameter 'city' or 'latitude'+'longitude' is required" });
    return;
  }

  try {
    const weather: WeatherResponse = hasCity
      ? await getWeatherByCity(cityParam as string)
      : await getWeatherByCoordinates(latitude as number, longitude as number);
    res.status(200).json(weather);
  } catch (error) {
    handleError(error, res);
  }
};
