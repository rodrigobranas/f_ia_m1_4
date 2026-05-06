import { useEffect, useState, type FormEvent } from "react";
import { Loader2, MapPin, Search } from "lucide-react";

interface SearchBarProps {
  onSubmit: (city: string) => void;
  initialValue?: string;
  isLoading?: boolean;
  suggestion?: string | null;
}

export const SearchBar = ({
  onSubmit,
  initialValue = "",
  isLoading = false,
  suggestion,
}: SearchBarProps) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (initialValue) setValue(initialValue);
  }, [initialValue]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim()) return;
    onSubmit(value.trim());
  };

  const handleSuggestion = () => {
    if (!suggestion) return;
    setValue(suggestion);
    onSubmit(suggestion);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="relative flex items-center">
        <Search className="absolute left-4 h-5 w-5 text-white/60" aria-hidden="true" />
        <input
          type="search"
          aria-label="Search for a city"
          placeholder="Search city, region or country"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="h-12 w-full rounded-2xl border border-white/15 bg-white/10 pl-11 pr-28 text-base text-white placeholder:text-white/55 backdrop-blur-xl transition focus:border-white/30 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/30"
        />
        <button
          type="submit"
          disabled={isLoading || !value.trim()}
          className="absolute right-1.5 inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/95 px-3 text-sm font-semibold text-slate-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Search</span>
        </button>
      </div>
      {suggestion ? (
        <button
          type="button"
          onClick={handleSuggestion}
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-white/80 transition hover:text-white"
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          Use my location: <span className="font-medium">{suggestion}</span>
        </button>
      ) : null}
    </form>
  );
};
