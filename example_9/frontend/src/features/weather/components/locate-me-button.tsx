import { MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

type LocateMeButtonProps = {
  onClick: () => void;
  isLocating: boolean;
};

export function LocateMeButton({ onClick, isLocating }: LocateMeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLocating}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded-md border border-hairline bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-soft focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60',
      )}
    >
      <MapPin size={16} aria-hidden="true" />
      {isLocating ? 'Localizando…' : 'Usar minha localização'}
    </button>
  );
}
