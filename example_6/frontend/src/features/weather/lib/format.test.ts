import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatLocationLine,
  formatPercentage,
  formatTemperature,
  formatUv,
  formatWeekday,
  formatWind,
} from "./format";

describe("format helpers", () => {
  it("should format temperature with degree symbol and no decimals", () => {
    expect(formatTemperature(22.4)).toBe("22°");
    expect(formatTemperature(-3.6)).toBe("-4°");
  });

  it("should format percentage and wind", () => {
    expect(formatPercentage(42)).toBe("42%");
    expect(formatWind(12.345)).toBe("12.3 km/h");
  });

  it("should format uv with one decimal", () => {
    expect(formatUv(6.49)).toBe("6.5");
  });

  it("should pick admin1 when different from city", () => {
    expect(formatLocationLine("Lisbon", "Portugal", "Lisbon District")).toBe(
      "Lisbon District, Portugal",
    );
  });

  it("should fall back to country only when admin1 matches city", () => {
    expect(formatLocationLine("Lisbon", "Portugal", "Lisbon")).toBe("Portugal");
  });
});

describe("formatWeekday", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-30T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should label today's date as 'Today'", () => {
    expect(formatWeekday("2026-04-30")).toBe("Today");
  });

  it("should return short weekday for other days", () => {
    expect(formatWeekday("2026-05-01")).toMatch(/Fri/);
  });
});
