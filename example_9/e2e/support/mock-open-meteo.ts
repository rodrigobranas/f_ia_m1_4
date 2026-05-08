import type { Page, Route } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// page.route runs in the browser and cannot intercept fetches issued by the
// Express BFF (which calls Open-Meteo server-side). Per the PRD the browser
// only ever talks to the BFF, so we intercept those endpoints here. Fixtures
// therefore match the BFF response shape (City[] and WeatherSnapshot), not the
// raw Open-Meteo payloads. blockOpenMeteoUpstream is exported as defense in
// depth in case a future change ever makes the browser attempt Open-Meteo.
const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(__dirname, '..', 'fixtures');

export type GeocodingFixtureName = 'geocoding-sao-paulo' | 'geocoding-empty';
export type ForecastSuccessFixtureName = 'forecast-sao-paulo';
export type ForecastErrorFixtureName = 'forecast-error';

const CITIES_ROUTE_PATTERN = '**/api/v1/cities/search*';
const WEATHER_ROUTE_PATTERN = '**/api/v1/weather*';

function loadFixture<T>(name: string): T {
  const raw = readFileSync(join(FIXTURES_DIR, `${name}.json`), 'utf-8');
  return JSON.parse(raw) as T;
}

async function fulfillJson(route: Route, status: number, body: unknown): Promise<void> {
  await route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(body),
  });
}

export async function mockGeocoding(
  page: Page,
  fixture: GeocodingFixtureName,
): Promise<void> {
  const body = loadFixture<unknown>(fixture);
  await page.route(CITIES_ROUTE_PATTERN, (route) => fulfillJson(route, 200, body));
}

export type MockForecastInput =
  | { fixture: ForecastSuccessFixtureName }
  | { status: number; fixture?: ForecastErrorFixtureName };

export async function mockForecast(page: Page, input: MockForecastInput): Promise<void> {
  if ('status' in input) {
    const body = loadFixture<unknown>(input.fixture ?? 'forecast-error');
    await page.route(WEATHER_ROUTE_PATTERN, (route) =>
      fulfillJson(route, input.status, body),
    );
    return;
  }
  const body = loadFixture<unknown>(input.fixture);
  await page.route(WEATHER_ROUTE_PATTERN, (route) => fulfillJson(route, 200, body));
}

export async function unmockForecast(page: Page): Promise<void> {
  await page.unroute(WEATHER_ROUTE_PATTERN);
}

export async function blockOpenMeteoUpstream(page: Page): Promise<void> {
  await page.route('**/geocoding-api.open-meteo.com/**', (route) => route.abort());
  await page.route('**/api.open-meteo.com/**', (route) => route.abort());
}
