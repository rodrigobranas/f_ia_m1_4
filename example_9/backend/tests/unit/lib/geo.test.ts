import { describe, it, expect } from 'vitest';
import { deriveCityNameFromTimezone, haversineDistanceKm } from '../../../src/lib/geo';

describe('haversineDistanceKm', () => {
  it('returns zero for the same point', () => {
    const result = haversineDistanceKm(
      { latitude: -23.55, longitude: -46.63 },
      { latitude: -23.55, longitude: -46.63 },
    );

    expect(result).toBeCloseTo(0, 5);
  });

  it('matches the known distance between São Paulo and Rio de Janeiro (~360 km)', () => {
    const result = haversineDistanceKm(
      { latitude: -23.5505, longitude: -46.6333 },
      { latitude: -22.9068, longitude: -43.1729 },
    );

    expect(result).toBeGreaterThan(350);
    expect(result).toBeLessThan(380);
  });

  it('matches the known distance between Rio, Wisconsin and Rio de Janeiro (~8700 km)', () => {
    const result = haversineDistanceKm(
      { latitude: 43.4391, longitude: -89.2376 },
      { latitude: -22.9068, longitude: -43.1729 },
    );

    expect(result).toBeGreaterThan(8000);
    expect(result).toBeLessThan(9500);
  });
});

describe('deriveCityNameFromTimezone', () => {
  it('returns the trailing segment with underscores normalised', () => {
    expect(deriveCityNameFromTimezone('America/Sao_Paulo')).toBe('Sao Paulo');
    expect(deriveCityNameFromTimezone('America/New_York')).toBe('New York');
    expect(deriveCityNameFromTimezone('Asia/Tokyo')).toBe('Tokyo');
  });

  it('returns undefined for empty or generic timezones', () => {
    expect(deriveCityNameFromTimezone(undefined)).toBeUndefined();
    expect(deriveCityNameFromTimezone('')).toBeUndefined();
    expect(deriveCityNameFromTimezone('UTC')).toBeUndefined();
    expect(deriveCityNameFromTimezone('GMT')).toBeUndefined();
  });
});
