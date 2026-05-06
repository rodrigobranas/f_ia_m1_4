import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CurrentWeatherPanel } from "./CurrentWeatherPanel";
import type { CurrentWeather, DailyForecastEntry, Location } from "../types";

const location: Location = {
  name: "Lisbon",
  country: "Portugal",
  admin1: "Lisbon District",
  latitude: 38.7,
  longitude: -9.1,
  timezone: "Europe/Lisbon",
};

const current: CurrentWeather = {
  temperature: 22.4,
  apparentTemperature: 21,
  humidity: 60,
  precipitationProbability: 10,
  windSpeed: 12,
  uvIndex: 5,
  weatherCode: 95,
  isDay: true,
  observedAt: "2026-04-30T12:00",
};

const today: DailyForecastEntry = {
  date: "2026-04-30",
  temperatureMin: 15,
  temperatureMax: 24,
  weatherCode: 95,
  precipitationProbabilityMax: 80,
  uvIndexMax: 5,
  windSpeedMax: 16,
};

describe("CurrentWeatherPanel", () => {
  it("should render city, temperature, and condition label", () => {
    render(<CurrentWeatherPanel location={location} current={current} today={today} />);

    expect(screen.getByRole("heading", { name: "Lisbon" })).toBeInTheDocument();
    expect(screen.getByText(/Lisbon District, Portugal/)).toBeInTheDocument();
    expect(screen.getByText("22°")).toBeInTheDocument();
    expect(screen.getByText(/Thunderstorm/)).toBeInTheDocument();
    expect(screen.getByText(/H: 24°/)).toBeInTheDocument();
    expect(screen.getByText(/L: 15°/)).toBeInTheDocument();
  });
});
