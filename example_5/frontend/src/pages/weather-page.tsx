import { useCallback } from "react";
import {
  CurrentWeather,
  EmptyState,
  ErrorState,
  ForecastChart,
  LoadingState,
  SearchBar,
  getBackgroundGradient,
  useGeolocationSuggestion,
  useWeather,
} from "@/features/weather";

const DEFAULT_GRADIENT = "from-sky-500 via-blue-600 to-indigo-700";

const WeatherPage = () => {
  const { status, data, error, search, setData } = useWeather();

  useGeolocationSuggestion({
    enabled: status === "idle",
    onResolved: useCallback(setData, [setData]),
  });

  const gradient = data
    ? getBackgroundGradient(data.current.weatherCode, data.current.isDay)
    : DEFAULT_GRADIENT;

  return (
    <div
      className={`min-h-screen w-full bg-gradient-to-br ${gradient} transition-colors duration-700`}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex flex-col gap-4">
          <h1 className="text-center text-sm uppercase tracking-[0.3em] text-white/80">
            Painel de clima
          </h1>
          <SearchBar onSearch={search} disabled={status === "loading"} />
        </header>

        <main className="flex flex-1 flex-col gap-6">
          {status === "loading" ? <LoadingState /> : null}
          {status === "error" && error ? <ErrorState error={error} /> : null}
          {status !== "loading" && data ? (
            <>
              <CurrentWeather current={data.current} location={data.location} />
              <ForecastChart daily={data.daily} />
            </>
          ) : null}
          {status === "idle" && !data ? <EmptyState /> : null}
        </main>

        <footer className="text-center text-xs text-white/60">
          Dados meteorológicos: Open-Meteo
        </footer>
      </div>
    </div>
  );
};

export default WeatherPage;
