import { ValidationError } from '../lib/httpError';
import { MIN_QUERY_LENGTH } from '../schemas/weather.schema';
import type { OpenMeteoGeocodingClient } from '../data/clients/openMeteoGeocodingClient';
import { openMeteoGeocodingClient } from '../data/clients/openMeteoGeocodingClient';
import type { City, RawGeocodingResult } from '../types/weather';

export type CitySearchInput = {
  query: string;
  limit?: number;
};

export interface CitiesService {
  search(input: CitySearchInput): Promise<City[]>;
}

function normalizeResult(raw: RawGeocodingResult): City {
  return {
    id: raw.id,
    name: raw.name,
    region: raw.admin1,
    country: raw.country,
    countryCode: raw.country_code,
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
  };
}

export function createCitiesService(client: OpenMeteoGeocodingClient = openMeteoGeocodingClient): CitiesService {
  return {
    async search({ query, limit = 5 }) {
      const trimmed = query.trim();
      if (trimmed.length < MIN_QUERY_LENGTH) {
        throw new ValidationError(`q deve ter ao menos ${MIN_QUERY_LENGTH} caracteres`);
      }
      const results = await client.search(trimmed, limit);
      return results.map(normalizeResult);
    },
  };
}

export const citiesService = createCitiesService();
