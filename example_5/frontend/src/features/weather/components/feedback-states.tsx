import { CloudOff, Loader2, MapPin } from "lucide-react";
import { WeatherError } from "../types";

export const LoadingState = () => (
  <div className="flex flex-col items-center gap-3 rounded-3xl bg-white/10 p-10 text-white/85 ring-1 ring-white/20 backdrop-blur-xl">
    <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
    <p className="text-sm">Carregando clima...</p>
  </div>
);

export const ErrorState = ({ error }: { error: WeatherError }) => (
  <div
    role="alert"
    className="flex flex-col items-center gap-3 rounded-3xl bg-white/10 p-10 text-white ring-1 ring-white/20 backdrop-blur-xl"
  >
    <CloudOff className="h-8 w-8 text-white/85" aria-hidden="true" />
    <p className="text-base font-medium">{error.message}</p>
    <p className="text-xs text-white/65">Tente novamente com outra cidade.</p>
  </div>
);

export const EmptyState = () => (
  <div className="flex flex-col items-center gap-3 rounded-3xl bg-white/10 p-10 text-white/85 ring-1 ring-white/20 backdrop-blur-xl">
    <MapPin className="h-8 w-8" aria-hidden="true" />
    <p className="text-base font-medium text-white">Pesquise uma cidade</p>
    <p className="max-w-xs text-center text-xs text-white/70">
      Digite o nome da cidade para ver o clima atual e a previsão dos próximos 7 dias.
    </p>
  </div>
);
