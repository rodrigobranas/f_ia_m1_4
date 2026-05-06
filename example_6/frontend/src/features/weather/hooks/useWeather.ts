import { useCallback, useEffect, useRef, useState } from "react";
import { fetchWeather } from "../api/get-weather";
import type { WeatherError, WeatherResponse } from "../types";

type Status = "idle" | "loading" | "success" | "error";

interface UseWeatherState {
  status: Status;
  data: WeatherResponse | null;
  error: WeatherError | null;
  searchedCity: string | null;
}

const initialState: UseWeatherState = {
  status: "idle",
  data: null,
  error: null,
  searchedCity: null,
};

const isWeatherError = (value: unknown): value is WeatherError => {
  if (!value || typeof value !== "object") return false;
  return "code" in value && "message" in value;
};

export const useWeather = () => {
  const [state, setState] = useState<UseWeatherState>(initialState);
  const controllerRef = useRef<AbortController | null>(null);

  const search = useCallback(async (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState((prev) => ({ ...prev, status: "loading", error: null, searchedCity: trimmed }));

    try {
      const data = await fetchWeather(trimmed, controller.signal);
      if (controller.signal.aborted) return;
      setState({ status: "success", data, error: null, searchedCity: trimmed });
    } catch (error) {
      if (controller.signal.aborted) return;
      const weatherError: WeatherError = isWeatherError(error)
        ? error
        : { code: "UNKNOWN", message: "Something went wrong." };
      setState((prev) => ({ ...prev, status: "error", error: weatherError }));
    }
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return {
    status: state.status,
    data: state.data,
    error: state.error,
    searchedCity: state.searchedCity,
    search,
  };
};
