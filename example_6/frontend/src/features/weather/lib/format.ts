const TEMPERATURE_FORMATTER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const DECIMAL_FORMATTER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export const formatTemperature = (value: number): string => `${TEMPERATURE_FORMATTER.format(value)}°`;
export const formatPercentage = (value: number): string => `${TEMPERATURE_FORMATTER.format(value)}%`;
export const formatWind = (value: number): string => `${DECIMAL_FORMATTER.format(value)} km/h`;
export const formatUv = (value: number): string => DECIMAL_FORMATTER.format(value);

export const formatWeekday = (isoDate: string, today: Date = new Date()): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  const todayKey = today.toISOString().slice(0, 10);
  if (isoDate === todayKey) return "Today";
  return parsed.toLocaleDateString("en-US", { weekday: "short" });
};

export const formatLocationLine = (city: string, country: string, admin1?: string): string => {
  if (admin1 && admin1 !== city) return `${admin1}, ${country}`;
  return country;
};
