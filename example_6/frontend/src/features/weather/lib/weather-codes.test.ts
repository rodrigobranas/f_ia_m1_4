import { describe, expect, it } from "vitest";
import { resolveCondition } from "./weather-codes";

describe("resolveCondition", () => {
  it("should pick the day icon and mood for code 0 in daytime", () => {
    const result = resolveCondition(0, true);
    expect(result.label).toBe("Clear sky");
    expect(result.mood).toBe("clear-day");
  });

  it("should pick the night icon and mood for code 0 at night", () => {
    const result = resolveCondition(0, false);
    expect(result.mood).toBe("clear-night");
  });

  it("should map thunderstorm codes to thunderstorm mood", () => {
    const result = resolveCondition(95, true);
    expect(result.mood).toBe("thunderstorm");
    expect(result.label).toBe("Thunderstorm");
  });

  it("should fall back to cloudy for unknown codes", () => {
    const result = resolveCondition(9999, true);
    expect(result.mood).toBe("cloudy");
    expect(result.label).toBe("Unknown");
  });
});
