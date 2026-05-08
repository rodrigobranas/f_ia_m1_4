import { describe, it, expect } from 'vitest';
import { citySearchQuerySchema, weatherQuerySchema } from '../../../src/schemas/weather.schema';

describe('citySearchQuerySchema', () => {
  it('accepts q with default limit', () => {
    const parsed = citySearchQuerySchema.parse({ q: 'Sao Paulo' });
    expect(parsed.q).toBe('Sao Paulo');
    expect(parsed.limit).toBe(5);
  });

  it('coerces numeric limit string', () => {
    const parsed = citySearchQuerySchema.parse({ q: 'Rio', limit: '3' });
    expect(parsed.limit).toBe(3);
  });

  it('rejects missing q', () => {
    const result = citySearchQuerySchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('rejects empty q', () => {
    const result = citySearchQuerySchema.safeParse({ q: '' });
    expect(result.success).toBe(false);
  });

  it('rejects q longer than 64 chars', () => {
    const result = citySearchQuerySchema.safeParse({ q: 'a'.repeat(65) });
    expect(result.success).toBe(false);
  });

  it('rejects limit out of bounds', () => {
    expect(citySearchQuerySchema.safeParse({ q: 'Rio', limit: '0' }).success).toBe(false);
    expect(citySearchQuerySchema.safeParse({ q: 'Rio', limit: '11' }).success).toBe(false);
  });
});

describe('weatherQuerySchema', () => {
  it('accepts numeric strings within range', () => {
    const parsed = weatherQuerySchema.parse({ lat: '-23.55', lon: '-46.63' });
    expect(parsed.lat).toBeCloseTo(-23.55);
    expect(parsed.lon).toBeCloseTo(-46.63);
    expect(parsed.city).toBeUndefined();
  });

  it('accepts optional city label', () => {
    const parsed = weatherQuerySchema.parse({ lat: '0', lon: '0', city: 'Quito' });
    expect(parsed.city).toBe('Quito');
  });

  it('rejects lat above 90', () => {
    expect(weatherQuerySchema.safeParse({ lat: '200', lon: '0' }).success).toBe(false);
  });

  it('rejects lon below -180', () => {
    expect(weatherQuerySchema.safeParse({ lat: '0', lon: '-200' }).success).toBe(false);
  });

  it('rejects missing lat or lon', () => {
    expect(weatherQuerySchema.safeParse({ lon: '0' }).success).toBe(false);
    expect(weatherQuerySchema.safeParse({ lat: '0' }).success).toBe(false);
  });

  it('rejects city longer than 120 chars', () => {
    const result = weatherQuerySchema.safeParse({ lat: '0', lon: '0', city: 'a'.repeat(121) });
    expect(result.success).toBe(false);
  });
});
