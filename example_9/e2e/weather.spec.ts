import { expect, test } from '@playwright/test';
import {
  mockForecast,
  mockGeocoding,
  unmockForecast,
} from './support/mock-open-meteo';

test.describe.configure({ mode: 'serial' });

test.describe('Painel de Clima', () => {
  test('document declares pt-BR and the product title (BUG-02 / BUG-03)', async ({ page }) => {
    await mockGeocoding(page, 'geocoding-empty');

    await page.goto('/');

    await expect(page).toHaveTitle('Painel de Clima');
    const lang = await page.evaluate(() => document.documentElement.lang);
    expect(lang).toBe('pt-BR');
  });

  test('search → select → weather (golden path)', async ({ page }) => {
    await mockGeocoding(page, 'geocoding-sao-paulo');
    await mockForecast(page, { fixture: 'forecast-sao-paulo' });

    await page.goto('/');

    await test.step('initial empty state is visible', async () => {
      await expect(
        page.getByRole('heading', { name: /comece buscando uma cidade/i }),
      ).toBeVisible();
    });

    await test.step('typing surfaces suggestions', async () => {
      const search = page.getByRole('combobox', { name: /buscar cidade/i });
      await search.fill('São');
      const listbox = page.getByRole('listbox', { name: /sugestões de cidades/i });
      await expect(listbox).toBeVisible();
      await expect(listbox.getByRole('option').first()).toContainText('São Paulo');
    });

    await test.step('selecting the first option loads the weather', async () => {
      const firstOption = page
        .getByRole('listbox', { name: /sugestões de cidades/i })
        .getByRole('option')
        .first();
      await firstOption.click();
    });

    await test.step('current weather card renders required fields', async () => {
      const card = page.getByRole('article', { name: /clima atual em são paulo/i });
      await expect(card).toBeVisible();
      await expect(card.getByRole('heading', { name: 'São Paulo' })).toBeVisible();
      await expect(card).toContainText('23°C');
      await expect(card).toContainText('Sensação térmica de 22°C');
      await expect(card).toContainText('Predominantemente claro');
      await expect(card).toContainText('12 km/h');
      await expect(card).toContainText('65%');
    });

    await test.step('forecast list renders 7 days', async () => {
      const forecast = page.getByRole('region', {
        name: /previsão para os próximos dias/i,
      });
      await expect(forecast).toBeVisible();
      await expect(forecast.getByRole('listitem')).toHaveCount(7);
    });
  });

  test('geolocation granted → weather', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: -23.5505, longitude: -46.6333 });

    await mockGeocoding(page, 'geocoding-sao-paulo');
    await mockForecast(page, { fixture: 'forecast-sao-paulo' });

    await page.goto('/');

    await page.getByRole('button', { name: /usar minha localização/i }).click();

    const card = page.getByRole('article', { name: /clima atual em são paulo/i });
    await expect(card).toBeVisible();
    await expect(card.getByRole('heading', { name: 'São Paulo' })).toBeVisible();

    const forecast = page.getByRole('region', {
      name: /previsão para os próximos dias/i,
    });
    await expect(forecast.getByRole('listitem')).toHaveCount(7);
  });

  test('geolocation denied → fallback to search', async ({ page }) => {
    await page.addInitScript(() => {
      const denyError = {
        code: 1,
        message: 'User denied Geolocation',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      };
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (
            _success: PositionCallback,
            error?: PositionErrorCallback,
          ) => {
            if (error) error(denyError as GeolocationPositionError);
          },
          watchPosition: () => 0,
          clearWatch: () => undefined,
        },
      });
    });

    await mockGeocoding(page, 'geocoding-sao-paulo');
    await mockForecast(page, { fixture: 'forecast-sao-paulo' });

    await page.goto('/');

    await page.getByRole('button', { name: /usar minha localização/i }).click();

    const errorAlert = page.getByRole('alert').filter({ hasText: /permissão/i });
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(/busca textual/i);

    await page.getByRole('combobox', { name: /buscar cidade/i }).fill('São');
    await page
      .getByRole('listbox', { name: /sugestões de cidades/i })
      .getByRole('option')
      .first()
      .click();

    await expect(
      page.getByRole('article', { name: /clima atual em são paulo/i }),
    ).toBeVisible();
  });

  test('unknown city → empty state in listbox', async ({ page }) => {
    await mockGeocoding(page, 'geocoding-empty');

    await page.goto('/');

    await page.getByRole('combobox', { name: /buscar cidade/i }).fill('Zxqw');

    const listbox = page.getByRole('listbox', { name: /sugestões de cidades/i });
    await expect(listbox).toBeVisible();
    await expect(listbox).toContainText(/nenhuma cidade encontrada/i);
    await expect(listbox.getByRole('option')).toHaveCount(0);
  });

  test('provider unavailable → retry recovers', async ({ page }) => {
    await mockGeocoding(page, 'geocoding-sao-paulo');
    await mockForecast(page, { status: 502, fixture: 'forecast-error' });

    await page.goto('/');

    await page.getByRole('combobox', { name: /buscar cidade/i }).fill('São');
    await page
      .getByRole('listbox', { name: /sugestões de cidades/i })
      .getByRole('option')
      .first()
      .click();

    const errorBoundary = page.getByRole('alert').filter({
      hasText: /não conseguimos carregar o clima/i,
    });
    await expect(errorBoundary).toBeVisible();
    const retry = errorBoundary.getByRole('button', { name: /tentar novamente/i });
    await expect(retry).toBeVisible();

    await unmockForecast(page);
    await mockForecast(page, { fixture: 'forecast-sao-paulo' });

    await retry.click();

    await expect(
      page.getByRole('article', { name: /clima atual em são paulo/i }),
    ).toBeVisible();
  });
});
