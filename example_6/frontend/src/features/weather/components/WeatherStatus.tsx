import { AlertCircle, Loader2, Search as SearchIcon } from "lucide-react";
import type { WeatherError } from "../types";

interface LoadingStateProps {
  city: string;
}

export const LoadingState = ({ city }: LoadingStateProps) => (
  <div className="flex flex-col items-center gap-3 rounded-3xl border border-white/15 bg-white/10 p-10 text-center text-white backdrop-blur-xl">
    <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
    <p className="text-base font-medium">Loading weather…</p>
    <p className="text-sm text-white/70">Fetching forecast for “{city}”.</p>
  </div>
);

interface ErrorStateProps {
  error: WeatherError;
}

export const ErrorState = ({ error }: ErrorStateProps) => (
  <div
    role="alert"
    className="flex flex-col items-center gap-3 rounded-3xl border border-rose-200/30 bg-rose-500/15 p-8 text-center text-white backdrop-blur-xl"
  >
    <AlertCircle className="h-7 w-7 text-rose-100" aria-hidden="true" />
    <p className="text-base font-semibold">We couldn't load the weather</p>
    <p className="max-w-sm text-sm text-white/85">{error.message}</p>
  </div>
);

export const IdleState = () => (
  <div className="flex flex-col items-center gap-3 rounded-3xl border border-white/15 bg-white/5 p-10 text-center text-white backdrop-blur-xl">
    <SearchIcon className="h-8 w-8 text-white/80" aria-hidden="true" />
    <p className="text-base font-medium">Search a city to see the weather</p>
    <p className="max-w-sm text-sm text-white/70">
      Type a city name above and we'll show the current conditions plus a 7-day forecast.
    </p>
  </div>
);
