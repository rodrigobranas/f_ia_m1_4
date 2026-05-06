import type { Request, Response } from "express";
import { getWeatherForCity } from "../services/weather.service";
import { CityNotFoundError, WeatherProviderError } from "../services/errors";

const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const BAD_GATEWAY = 502;

export const handleGetWeather = async (req: Request, res: Response): Promise<Response> => {
  const cityParam = req.query.city;
  if (typeof cityParam !== "string" || cityParam.trim().length === 0) {
    return res.status(BAD_REQUEST).json({
      error: "INVALID_CITY",
      message: "Query parameter 'city' is required",
    });
  }

  try {
    const weather = await getWeatherForCity(cityParam);
    return res.status(200).json(weather);
  } catch (error) {
    if (error instanceof CityNotFoundError) {
      return res.status(NOT_FOUND).json({
        error: "CITY_NOT_FOUND",
        message: `Could not find city '${cityParam}'`,
      });
    }
    if (error instanceof WeatherProviderError) {
      return res.status(BAD_GATEWAY).json({
        error: "WEATHER_PROVIDER_FAILURE",
        message: "Failed to retrieve weather data from provider",
      });
    }
    throw error;
  }
};
