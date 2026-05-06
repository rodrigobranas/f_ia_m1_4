import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchWeatherMock } = vi.hoisted(() => ({ fetchWeatherMock: vi.fn() }));

vi.mock("../api/get-weather", () => ({
  fetchWeather: fetchWeatherMock,
}));

import { useWeather } from "./useWeather";
import type { WeatherResponse } from "../types";

const sampleResponse: WeatherResponse = {
  location: {
    name: "Lisbon",
    country: "Portugal",
    latitude: 38.7,
    longitude: -9.1,
    timezone: "Europe/Lisbon",
  },
  current: {
    temperature: 22,
    apparentTemperature: 21,
    humidity: 60,
    precipitationProbability: 10,
    windSpeed: 12,
    uvIndex: 5,
    weatherCode: 1,
    isDay: true,
    observedAt: "2026-04-30T12:00",
  },
  daily: [
    {
      date: "2026-04-30",
      temperatureMin: 15,
      temperatureMax: 24,
      weatherCode: 1,
      precipitationProbabilityMax: 20,
      uvIndexMax: 6,
      windSpeedMax: 14,
    },
  ],
};

describe("useWeather", () => {
  beforeEach(() => {
    fetchWeatherMock.mockReset();
  });

  it("should expose loading and success states for a successful fetch", async () => {
    fetchWeatherMock.mockResolvedValue(sampleResponse);

    const { result } = renderHook(() => useWeather());
    expect(result.current.status).toBe("idle");

    await act(async () => {
      await result.current.search("Lisbon");
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(sampleResponse);
    expect(result.current.error).toBeNull();
  });

  it("should expose error state when fetch rejects with a WeatherError", async () => {
    fetchWeatherMock.mockRejectedValue({ code: "CITY_NOT_FOUND", message: "nope" });

    const { result } = renderHook(() => useWeather());

    await act(async () => {
      await result.current.search("Atlantis");
    });

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toEqual({ code: "CITY_NOT_FOUND", message: "nope" });
  });

  it("should ignore empty searches", async () => {
    const { result } = renderHook(() => useWeather());
    await act(async () => {
      await result.current.search("   ");
    });
    expect(fetchWeatherMock).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });
});
