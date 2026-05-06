import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findCityCoordinates: vi.fn(),
  fetchForecast: vi.fn(),
}));

vi.mock("../data/clients/open-meteo.client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../data/clients/open-meteo.client")>();
  return {
    ...actual,
    findCityCoordinates: mocks.findCityCoordinates,
    fetchForecast: mocks.fetchForecast,
  };
});

const sampleLocation = {
  name: "Lisbon",
  country: "Portugal",
  admin1: "Lisbon",
  latitude: 38.71,
  longitude: -9.13,
  timezone: "Europe/Lisbon",
};

const sampleForecast = {
  current: {
    time: "2026-04-30T12:00",
    temperature_2m: 22.4,
    apparent_temperature: 21,
    relative_humidity_2m: 60,
    precipitation_probability: 10,
    wind_speed_10m: 14.2,
    uv_index: 6.5,
    weather_code: 1,
    is_day: 1,
  },
  daily: {
    time: ["2026-04-30"],
    temperature_2m_max: [24],
    temperature_2m_min: [15],
    weather_code: [1],
    precipitation_probability_max: [10],
    uv_index_max: [7],
    wind_speed_10m_max: [16],
  },
};

const startServer = async (): Promise<{ server: Server; baseUrl: string }> => {
  const { createApp } = await import("../app");
  const app = createApp();
  return await new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address() as AddressInfo;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
};

const closeServer = (server: Server): Promise<void> =>
  new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

describe("GET /weather", () => {
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    mocks.findCityCoordinates.mockReset();
    mocks.fetchForecast.mockReset();
    const started = await startServer();
    server = started.server;
    baseUrl = started.baseUrl;
  });

  afterEach(async () => {
    await closeServer(server);
  });

  it("should return 400 when city is missing", async () => {
    const response = await fetch(`${baseUrl}/weather`);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("INVALID_CITY");
  });

  it("should return 200 with weather payload on success", async () => {
    mocks.findCityCoordinates.mockResolvedValue(sampleLocation);
    mocks.fetchForecast.mockResolvedValue(sampleForecast);

    const response = await fetch(`${baseUrl}/weather?city=Lisbon`);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.location.name).toBe("Lisbon");
    expect(body.current.temperature).toBe(22.4);
    expect(body.daily).toHaveLength(1);
  });

  it("should return 404 when city is unknown", async () => {
    mocks.findCityCoordinates.mockResolvedValue(null);

    const response = await fetch(`${baseUrl}/weather?city=Atlantis`);
    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.error).toBe("CITY_NOT_FOUND");
  });

  it("should return 502 when provider fails", async () => {
    const { OpenMeteoError } = await import("../data/clients/open-meteo.client");
    mocks.findCityCoordinates.mockResolvedValue(sampleLocation);
    mocks.fetchForecast.mockRejectedValue(new OpenMeteoError("upstream down"));

    const response = await fetch(`${baseUrl}/weather?city=Lisbon`);
    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error).toBe("WEATHER_PROVIDER_FAILURE");
  });
});
