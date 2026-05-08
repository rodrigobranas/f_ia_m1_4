import { AlertCircle, Cloud, Loader2, MapPinned } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ApiStatus } from '../types';

type WeatherStateBoundaryProps = {
  status: ApiStatus;
  error: string | null;
  hasSelection: boolean;
  onRetry: () => void;
  children: ReactNode;
};

export function WeatherStateBoundary({
  status,
  error,
  hasSelection,
  onRetry,
  children,
}: WeatherStateBoundaryProps) {
  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-hairline bg-canvas p-12 text-center"
      >
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-base text-body">Carregando clima…</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-4 rounded-xl border border-error/40 bg-canvas p-10 text-center"
      >
        <AlertCircle className="h-8 w-8 text-error" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="font-display text-2xl text-ink">Não conseguimos carregar o clima</h2>
          <p className="text-sm text-body">
            {error ?? 'O serviço externo está indisponível no momento.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-active focus:outline-none focus:ring-2 focus:ring-primary/40"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  if (status === 'success') {
    return <div aria-live="polite">{children}</div>;
  }

  if (!hasSelection) {
    return (
      <div
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-4 rounded-xl border border-hairline bg-surface-card p-12 text-center"
      >
        <Cloud className="h-10 w-10 text-primary" aria-hidden="true" />
        <div className="space-y-2">
          <h2 className="font-display text-2xl text-ink">
            Comece buscando uma cidade
          </h2>
          <p className="max-w-md text-sm text-body">
            Digite o nome de uma cidade no campo acima ou use o botão{' '}
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <MapPinned size={14} aria-hidden="true" /> Usar minha localização
            </span>{' '}
            para ver o clima da sua região.
          </p>
        </div>
      </div>
    );
  }

  return <div aria-live="polite">{children}</div>;
}
