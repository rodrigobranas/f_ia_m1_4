import { useEffect } from "react";
import { fetchWeatherByCoordinates } from "../api/weather";
import { WeatherResponse } from "../types";

interface Options {
  enabled: boolean;
  onResolved: (data: WeatherResponse) => void;
}

export const useGeolocationSuggestion = ({ enabled, onResolved }: Options): void => {
  useEffect(() => {
    if (!enabled) return;
    if (!("geolocation" in navigator)) return;

    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      async position => {
        try {
          const data = await fetchWeatherByCoordinates(
            position.coords.latitude,
            position.coords.longitude
          );
          if (!cancelled) onResolved(data);
        } catch {
          /* optional suggestion — silent fail */
        }
      },
      () => undefined,
      { enableHighAccuracy: false, timeout: 5000 }
    );

    return () => {
      cancelled = true;
    };
  }, [enabled, onResolved]);
};
