import { describe, expect, it, vi } from "vitest";
import { getWeatherForCity } from "./weather.service";
import { CityNotFoundError, WeatherProviderError } from "./errors";
import { OpenMeteoError, type ForecastApiResponse } from "../data/clients/open-meteo.client";
import type { Location } from "../types/weather";

const sampleLocation: Location = {
  name: "Lisbon",
  country: "Portugal",
  admin1: "Lisbon",
  latitude: 38.71,
  longitude: -9.13,
  timezone: "Europe/Lisbon",
};

const sampleForecast: ForecastApiResponse = {
  current: {
    time: "2026-04-30T12:00",
    temperature_2m: 22.4,
    apparent_temperature: 21.0,
    relative_humidity_2m: 60,
    precipitation_probability: 10,
    wind_speed_10m: 14.2,
    uv_index: 6.5,
    weather_code: 1,
    is_day: 1,
  },
  daily: {
    time: ["2026-04-30", "2026-05-01"],
    temperature_2m_max: [24, 25],
    temperature_2m_min: [15, 16],
    weather_code: [1, 3],
    precipitation_probability_max: [10, 40],
    uv_index_max: [7, 6],
    wind_speed_10m_max: [16, 18],
  },
};

describe("getWeatherForCity", () => {
  it("should return mapped weather data for a valid city", async () => {
    const geocode = vi.fn().mockResolvedValue(sampleLocation);
    const forecast = vi.fn().mockResolvedValue(sampleForecast);

    const result = await getWeatherForCity("Lisbon", { geocode, forecast });

    expect(geocode).toHaveBeenCalledWith("Lisbon");
    expect(forecast).toHaveBeenCalledWith(sampleLocation);
    expect(result.location.name).toBe("Lisbon");
    expect(result.current.temperature).toBe(22.4);
    expect(result.current.isDay).toBe(true);
    expect(result.daily).toHaveLength(2);
    expect(result.daily[0]).toMatchObject({
      date: "2026-04-30",
      temperatureMin: 15,
      temperatureMax: 24,
    });
  });

  it("should throw CityNotFoundError when geocoding has no match", async () => {
    const geocode = vi.fn().mockResolvedValue(null);
    const forecast = vi.fn();

    await expect(getWeatherForCity("Atlantis", { geocode, forecast })).rejects.toBeInstanceOf(
      CityNotFoundError,
    );
    expect(forecast).not.toHaveBeenCalled();
  });

  it("should throw CityNotFoundError when city is empty", async () => {
    const geocode = vi.fn();
    const forecast = vi.fn();

    await expect(getWeatherForCity("   ", { geocode, forecast })).rejects.toBeInstanceOf(
      CityNotFoundError,
    );
    expect(geocode).not.toHaveBeenCalled();
  });

  it("should wrap geocoding provider failures as WeatherProviderError", async () => {
    const geocode = vi.fn().mockRejectedValue(new OpenMeteoError("boom"));
    const forecast = vi.fn();

    await expect(getWeatherForCity("Lisbon", { geocode, forecast })).rejects.toBeInstanceOf(
      WeatherProviderError,
    );
  });

  it("should wrap forecast provider failures as WeatherProviderError", async () => {
    const geocode = vi.fn().mockResolvedValue(sampleLocation);
    const forecast = vi.fn().mockRejectedValue(new OpenMeteoError("forecast down"));

    await expect(getWeatherForCity("Lisbon", { geocode, forecast })).rejects.toBeInstanceOf(
      WeatherProviderError,
    );
  });
});
