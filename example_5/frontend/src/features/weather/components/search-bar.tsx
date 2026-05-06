import { Search } from "lucide-react";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  onSearch: (city: string) => void;
  disabled: boolean;
  initialValue?: string;
}

export const SearchBar = ({ onSearch, disabled, initialValue = "" }: Props) => {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSearch(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full items-center gap-2 rounded-2xl bg-white/15 p-2 backdrop-blur-xl ring-1 ring-white/20 shadow-lg"
    >
      <Search className="ml-2 h-5 w-5 text-white/70" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={event => setValue(event.target.value)}
        placeholder="Buscar cidade"
        aria-label="Cidade"
        autoComplete="off"
        className="flex-1 bg-transparent text-base text-white placeholder:text-white/60 focus:outline-none"
      />
      <Button
        type="submit"
        disabled={disabled || value.trim().length === 0}
        className="rounded-xl bg-white/25 text-white hover:bg-white/35 disabled:opacity-40"
      >
        Buscar
      </Button>
    </form>
  );
};
