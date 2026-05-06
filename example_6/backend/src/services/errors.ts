export class CityNotFoundError extends Error {
  constructor(city: string) {
    super(`City not found: ${city}`);
    this.name = "CityNotFoundError";
  }
}

export class WeatherProviderError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "WeatherProviderError";
  }
}
