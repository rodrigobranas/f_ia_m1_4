const DAY_FORMATTER = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
const FULL_DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
});

export const formatTemperature = (value: number): string => `${Math.round(value)}°`;

export const formatDayLabel = (isoDate: string, isToday: boolean): string => {
  if (isToday) return "Hoje";
  const date = new Date(`${isoDate}T12:00:00`);
  return DAY_FORMATTER.format(date).replace(".", "").replace(/^./, c => c.toUpperCase());
};

export const formatFullDate = (date: Date): string => {
  const text = FULL_DATE_FORMATTER.format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const describeUv = (value: number): string => {
  if (value < 3) return "Baixo";
  if (value < 6) return "Moderado";
  if (value < 8) return "Alto";
  if (value < 11) return "Muito alto";
  return "Extremo";
};
