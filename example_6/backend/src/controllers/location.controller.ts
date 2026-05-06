import type { Request, Response } from "express";
import { reverseLookup } from "../services/location.service";
import { CityNotFoundError, WeatherProviderError } from "../services/errors";

const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const BAD_GATEWAY = 502;

const MIN_LATITUDE = -90;
const MAX_LATITUDE = 90;
const MIN_LONGITUDE = -180;
const MAX_LONGITUDE = 180;

const parseCoordinate = (raw: unknown, min: number, max: number): number | null => {
  if (typeof raw !== "string") return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  if (value < min || value > max) return null;
  return value;
};

export const handleReverseLookup = async (req: Request, res: Response): Promise<Response> => {
  const latitude = parseCoordinate(req.query.latitude, MIN_LATITUDE, MAX_LATITUDE);
  const longitude = parseCoordinate(req.query.longitude, MIN_LONGITUDE, MAX_LONGITUDE);

  if (latitude === null || longitude === null) {
    return res.status(BAD_REQUEST).json({
      error: "INVALID_COORDINATES",
      message: "Query params 'latitude' and 'longitude' are required and must be valid numbers",
    });
  }

  try {
    const location = await reverseLookup({ latitude, longitude });
    return res.status(200).json(location);
  } catch (error) {
    if (error instanceof CityNotFoundError) {
      return res.status(NOT_FOUND).json({
        error: "LOCATION_NOT_FOUND",
        message: "No location found for the provided coordinates",
      });
    }
    if (error instanceof WeatherProviderError) {
      return res.status(BAD_GATEWAY).json({
        error: "WEATHER_PROVIDER_FAILURE",
        message: "Failed to retrieve location data from provider",
      });
    }
    throw error;
  }
};
