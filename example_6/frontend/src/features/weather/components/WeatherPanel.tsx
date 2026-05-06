import { useMemo } from "react";
import { useWeather } from "../hooks/useWeather";
import { useGeolocationCity } from "../hooks/useGeolocationCity";
import { resolveCondition } from "../lib/weather-codes";
import { gradientFor } from "../lib/gradients";
import { CurrentWeatherPanel } from "./CurrentWeatherPanel";
import { SearchBar } from "./SearchBar";
import { SevenDayForecast } from "./SevenDayForecast";
import { WeatherMetrics } from "./WeatherMetrics";
import { ErrorState, IdleState, LoadingState } from "./WeatherStatus";

const DEFAULT_GRADIENT = "from-slate-700 via-slate-800 to-slate-950";

export const WeatherPanel = () => {
  const { status, data, error, searchedCity, search } = useWeather();
  const suggestion = useGeolocationCity(status === "idle");

  const gradient = useMemo(() => {
    if (!data) return DEFAULT_GRADIENT;
    const condition = resolveCondition(data.current.weatherCode, data.current.isDay);
    return gradientFor(condition.mood);
  }, [data]);

  const todayEntry = useMemo(() => {
    if (!data) return undefined;
    const todayKey = new Date().toISOString().slice(0, 10);
    return data.daily.find((entry) => entry.date === todayKey) ?? data.daily[0];
  }, [data]);

  return (
    <main
      className={`min-h-screen w-full bg-gradient-to-b ${gradient} transition-[background] duration-700`}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:py-12">
        <SearchBar
          onSubmit={search}
          isLoading={status === "loading"}
          suggestion={status === "idle" ? suggestion : null}
          initialValue={searchedCity ?? ""}
        />

        {status === "idle" ? <IdleState /> : null}
        {status === "loading" ? <LoadingState city={searchedCity ?? ""} /> : null}
        {status === "error" && error ? <ErrorState error={error} /> : null}

        {status === "success" && data ? (
          <div className="flex flex-col gap-6">
            <CurrentWeatherPanel
              location={data.location}
              current={data.current}
              today={todayEntry}
            />
            <WeatherMetrics current={data.current} />
            <SevenDayForecast daily={data.daily} currentTemperature={data.current.temperature} />
          </div>
        ) : null}
      </div>
    </main>
  );
};
