import { useEffect, useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useCitySearch } from '../hooks/use-city-search';
import type { City } from '../types';
import { formatCityLabel } from '../lib/format';
import { CitySuggestions } from './city-suggestions';
import { LocateMeButton } from './locate-me-button';

type SearchBoxProps = {
  onSelect: (city: City) => void;
  onLocateMe: () => void;
  isLocating?: boolean;
  initialValue?: string;
};

export function SearchBox({
  onSelect,
  onLocateMe,
  isLocating = false,
  initialValue = '',
}: SearchBoxProps) {
  const inputId = useId();
  const listboxId = useId();
  const statusId = useId();
  const [query, setQuery] = useState(initialValue);
  const [committedValue, setCommittedValue] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchEnabled = committedValue === null || query !== committedValue;
  const { items, status, error } = useCitySearch(query, { enabled: searchEnabled });

  useEffect(() => {
    setActiveIndex(items.length > 0 ? 0 : -1);
  }, [items]);

  useEffect(() => {
    if (status === 'loading' || items.length > 0 || error) {
      setIsOpen(true);
    } else if (query.trim().length < 2) {
      setIsOpen(false);
    }
  }, [status, items.length, error, query]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  function commitSelection(city: City) {
    onSelect(city);
    const label = formatCityLabel(city);
    setQuery(label);
    setCommittedValue(label);
    setIsOpen(false);
  }

  function handleInputChange(value: string) {
    setQuery(value);
    if (committedValue !== null && value !== committedValue) {
      setCommittedValue(null);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (items.length === 0) return;
      setIsOpen(true);
      setActiveIndex((current) => (current + 1) % items.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length === 0) return;
      setIsOpen(true);
      setActiveIndex((current) => (current - 1 + items.length) % items.length);
      return;
    }
    if (event.key === 'Enter') {
      if (activeIndex >= 0 && items[activeIndex]) {
        event.preventDefault();
        commitSelection(items[activeIndex]);
      }
      return;
    }
    if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  const hasMinQuery = query.trim().length >= 2;
  const showList =
    isOpen &&
    (status === 'loading' ||
      items.length > 0 ||
      Boolean(error) ||
      (status === 'success' && hasMinQuery));
  const activeOptionId =
    activeIndex >= 0 && items[activeIndex]
      ? `${listboxId}-option-${items[activeIndex].id}`
      : undefined;

  return (
    <div ref={containerRef} className="w-full">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-body-strong mb-2"
      >
        Buscar cidade
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              size={18}
              aria-hidden="true"
            />
            <input
              id={inputId}
              type="text"
              value={query}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (items.length > 0 || status === 'loading' || error) setIsOpen(true);
              }}
              placeholder="Digite ao menos 2 letras (ex.: São Paulo)"
              autoComplete="off"
              spellCheck={false}
              role="combobox"
              aria-expanded={showList}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={activeOptionId}
              aria-describedby={statusId}
              className="h-10 w-full rounded-md border border-hairline bg-canvas pl-10 pr-3 text-base text-ink placeholder:text-muted-soft focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <span id={statusId} className="sr-only" aria-live="polite">
            {status === 'loading' && 'Buscando cidades…'}
            {status === 'success' &&
              items.length > 0 &&
              `${items.length} sugestões disponíveis.`}
            {status === 'success' &&
              items.length === 0 &&
              query.trim().length >= 2 &&
              'Nenhuma cidade encontrada.'}
            {error && error}
          </span>
          {showList && (
            <CitySuggestions
              listboxId={listboxId}
              items={items}
              status={status}
              error={error}
              query={query}
              activeIndex={activeIndex}
              onActivate={setActiveIndex}
              onSelect={commitSelection}
            />
          )}
        </div>
        <LocateMeButton onClick={onLocateMe} isLocating={isLocating} />
      </div>
    </div>
  );
}
