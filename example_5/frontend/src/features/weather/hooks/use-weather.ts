import { useCallback, useState } from "react";
import { fetchWeatherByCity } from "../api/weather";
import { WeatherError, WeatherResponse } from "../types";

type Status = "idle" | "loading" | "success" | "error";

interface UseWeatherState {
  status: Status;
  data: WeatherResponse | null;
  error: WeatherError | null;
  search: (city: string) => Promise<void>;
  setData: (data: WeatherResponse) => void;
}

const isWeatherError = (value: unknown): value is WeatherError =>
  typeof value === "object" &&
  value !== null &&
  "code" in value &&
  "message" in value;

export const useWeather = (): UseWeatherState => {
  const [status, setStatus] = useState<Status>("idle");
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [error, setError] = useState<WeatherError | null>(null);

  const search = useCallback(async (city: string): Promise<void> => {
    const trimmed = city.trim();
    if (!trimmed) {
      setError({ code: "invalid", message: "Informe uma cidade." });
      setStatus("error");
      return;
    }

    setStatus("loading");
    setError(null);
    try {
      const result = await fetchWeatherByCity(trimmed);
      setData(result);
      setStatus("success");
    } catch (err) {
      const weatherError: WeatherError = isWeatherError(err)
        ? err
        : { code: "unknown", message: "Erro inesperado." };
      setError(weatherError);
      setStatus("error");
    }
  }, []);

  const replaceData = useCallback((next: WeatherResponse): void => {
    setData(next);
    setError(null);
    setStatus("success");
  }, []);

  return { status, data, error, search, setData: replaceData };
};
