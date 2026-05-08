import type { ApiStatus, City } from '../types';
import { cn } from '@/lib/utils';

type CitySuggestionsProps = {
  listboxId: string;
  items: City[];
  status: ApiStatus;
  error: string | null;
  query: string;
  activeIndex: number;
  onActivate: (index: number) => void;
  onSelect: (city: City) => void;
};

export function CitySuggestions({
  listboxId,
  items,
  status,
  error,
  query,
  activeIndex,
  onActivate,
  onSelect,
}: CitySuggestionsProps) {
  const trimmedQuery = query.trim();
  const showEmpty =
    status === 'success' && items.length === 0 && trimmedQuery.length >= 2;

  return (
    <ul
      id={listboxId}
      role="listbox"
      aria-label="Sugestões de cidades"
      className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-lg border border-hairline bg-canvas shadow-sm animate-fade-in"
    >
      {status === 'loading' && (
        <li className="px-4 py-3 text-sm text-muted" aria-hidden="true">
          Buscando cidades…
        </li>
      )}
      {error && status === 'error' && (
        <li className="px-4 py-3 text-sm text-error" role="alert">
          {error}
        </li>
      )}
      {showEmpty && (
        <li className="px-4 py-3 text-sm text-muted">
          Nenhuma cidade encontrada para "{trimmedQuery}".
        </li>
      )}
      {items.map((city, index) => {
        const optionId = `${listboxId}-option-${city.id}`;
        const isActive = index === activeIndex;
        return (
          <li
            key={city.id}
            id={optionId}
            role="option"
            aria-selected={isActive}
            onMouseDown={(event) => {
              event.preventDefault();
              onSelect(city);
            }}
            onMouseEnter={() => onActivate(index)}
            className={cn(
              'cursor-pointer px-4 py-3 text-sm transition-colors',
              isActive
                ? 'bg-surface-card text-ink'
                : 'text-body hover:bg-surface-soft',
            )}
          >
            <span className="block font-medium text-ink">{city.name}</span>
            <span className="block text-xs text-muted">
              {[city.region, city.country].filter(Boolean).join(', ')}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
