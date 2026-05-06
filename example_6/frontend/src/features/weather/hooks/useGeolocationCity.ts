import { useEffect, useState } from "react";
import { fetchReverseLookup } from "../api/reverse-lookup";

const TIMEOUT_MS = 8_000;

export const useGeolocationCity = (enabled: boolean): string | null => {
  const [city, setCity] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    const controller = new AbortController();
    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const location = await fetchReverseLookup(
            { latitude: position.coords.latitude, longitude: position.coords.longitude },
            controller.signal,
          );
          if (!cancelled && location?.name) setCity(location.name);
        } catch {
          // best-effort suggestion — silently ignore failures
        }
      },
      () => {
        // permission denied or unavailable — ignore
      },
      { maximumAge: 60_000, timeout: TIMEOUT_MS },
    );

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [enabled]);

  return city;
};
