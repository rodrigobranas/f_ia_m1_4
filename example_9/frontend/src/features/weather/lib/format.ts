export function formatTemperature(value: number): string {
  return `${Math.round(value)}°C`;
}

export function formatWindSpeed(value: number): string {
  return `${Math.round(value)} km/h`;
}

export function formatHumidity(value: number): string {
  return `${Math.round(value)}%`;
}

export function formatObservedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatForecastDate(yyyyMmDd: string): string {
  const [year, month, day] = yyyyMmDd.split('-').map(Number);
  if (!year || !month || !day) return yyyyMmDd;
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
}

export function formatCityLabel(parts: {
  name: string;
  region?: string;
  country: string;
}): string {
  const tail = [parts.region, parts.country].filter(Boolean).join(', ');
  return tail.length > 0 ? `${parts.name}, ${tail}` : parts.name;
}
