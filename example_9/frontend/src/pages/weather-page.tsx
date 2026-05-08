import { useEffect, useMemo, useState } from 'react';
import { CurrentWeatherCard } from '@/features/weather/components/current-weather-card';
import { ForecastList } from '@/features/weather/components/forecast-list';
import { SearchBox } from '@/features/weather/components/search-box';
import { WeatherStateBoundary } from '@/features/weather/components/weather-state-boundary';
import { useGeolocation } from '@/features/weather/hooks/use-geolocation';
import { useWeather, type UseWeatherInput } from '@/features/weather/hooks/use-weather';
import type { City } from '@/features/weather/types';
import { formatCityLabel } from '@/features/weather/lib/format';

export function WeatherPage() {
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [coordsRequest, setCoordsRequest] =
    useState<{ latitude: number; longitude: number; cityLabel?: string } | null>(null);
  const geolocation = useGeolocation();

  const weatherInput: UseWeatherInput = useMemo(() => {
    if (selectedCity) {
      return {
        latitude: selectedCity.latitude,
        longitude: selectedCity.longitude,
        cityLabel: formatCityLabel(selectedCity),
      };
    }
    if (coordsRequest) return coordsRequest;
    return null;
  }, [selectedCity, coordsRequest]);

  const weather = useWeather(weatherInput);

  useEffect(() => {
    if (geolocation.status === 'success' && geolocation.coords) {
      setSelectedCity(null);
      setCoordsRequest({
        latitude: geolocation.coords.latitude,
        longitude: geolocation.coords.longitude,
      });
    }
  }, [geolocation.status, geolocation.coords]);

  function handleSelectCity(city: City) {
    setCoordsRequest(null);
    setSelectedCity(city);
    geolocation.reset();
  }

  const hasSelection = weatherInput !== null;
  const showGeoError = geolocation.status === 'error' && weather.status !== 'success';

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-hairline-soft bg-canvas">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 sm:px-8">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-full bg-primary"
            />
            <span className="text-base font-medium text-ink">Painel de Clima</span>
          </div>
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-muted hover:text-primary"
          >
            Dados por Open-Meteo
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
        <section className="mb-10">
          <p className="mb-3 text-xs font-medium uppercase tracking-[1.5px] text-muted">
            Como está o tempo?
          </p>
          <h1 className="font-display text-4xl text-ink sm:text-5xl">
            Confira o clima de qualquer cidade.
          </h1>
          <p className="mt-3 max-w-2xl text-base text-body">
            Busque uma cidade pelo nome ou use sua localização para ver as
            condições atuais e a previsão dos próximos 7 dias.
          </p>
        </section>

        <section className="mb-8">
          <SearchBox
            onSelect={handleSelectCity}
            onLocateMe={geolocation.request}
            isLocating={geolocation.status === 'loading'}
          />
          {showGeoError && geolocation.error && (
            <p
              role="alert"
              className="mt-3 rounded-md border border-error/30 bg-error/5 px-3 py-2 text-sm text-error"
            >
              {geolocation.error.message}
            </p>
          )}
          {selectedCity && (
            <p className="mt-3 text-sm text-muted">
              Mostrando clima de{' '}
              <span className="font-medium text-ink">
                {formatCityLabel(selectedCity)}
              </span>
              .
            </p>
          )}
        </section>

        <WeatherStateBoundary
          status={weather.status}
          error={weather.error}
          hasSelection={hasSelection}
          onRetry={weather.refetch}
        >
          {weather.data && (
            <div className="space-y-6">
              <CurrentWeatherCard
                city={weather.data.city}
                current={weather.data.current}
              />
              <ForecastList days={weather.data.daily} />
            </div>
          )}
        </WeatherStateBoundary>
      </main>

      <footer className="border-t border-hairline-soft bg-canvas">
        <div className="mx-auto max-w-5xl px-4 py-6 text-xs text-muted sm:px-8">
          Dados meteorológicos por{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary hover:underline"
          >
            Open-Meteo
          </a>
          . Distribuído sob a licença CC BY 4.0.
        </div>
      </footer>
    </div>
  );
}
