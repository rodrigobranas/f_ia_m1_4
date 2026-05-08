import { describe, it, expect } from 'vitest';
import { mapWeatherCode } from '../../../src/lib/weatherCodeMap';

describe('mapWeatherCode', () => {
  it('maps clear sky bucket', () => {
    expect(mapWeatherCode(0)).toEqual({ description: 'Céu limpo', icon: 'clear' });
    expect(mapWeatherCode(1).icon).toBe('clear');
  });

  it('maps partly cloudy bucket', () => {
    expect(mapWeatherCode(2)).toEqual({ description: 'Parcialmente nublado', icon: 'partly-cloudy' });
  });

  it('maps cloudy bucket', () => {
    expect(mapWeatherCode(3)).toEqual({ description: 'Nublado', icon: 'cloudy' });
  });

  it('maps fog bucket', () => {
    expect(mapWeatherCode(45).icon).toBe('fog');
    expect(mapWeatherCode(48).icon).toBe('fog');
  });

  it('maps drizzle bucket', () => {
    expect(mapWeatherCode(51).icon).toBe('drizzle');
    expect(mapWeatherCode(53).icon).toBe('drizzle');
    expect(mapWeatherCode(55).icon).toBe('drizzle');
  });

  it('maps rain bucket', () => {
    expect(mapWeatherCode(61).icon).toBe('rain');
    expect(mapWeatherCode(63).icon).toBe('rain');
    expect(mapWeatherCode(65).icon).toBe('rain-heavy');
  });

  it('maps snow bucket', () => {
    expect(mapWeatherCode(71).icon).toBe('snow');
    expect(mapWeatherCode(73).icon).toBe('snow');
    expect(mapWeatherCode(75).icon).toBe('snow');
  });

  it('maps shower bucket', () => {
    expect(mapWeatherCode(80).icon).toBe('rain');
    expect(mapWeatherCode(82).icon).toBe('rain-heavy');
  });

  it('maps thunderstorm bucket', () => {
    expect(mapWeatherCode(95).icon).toBe('thunderstorm');
    expect(mapWeatherCode(96).icon).toBe('thunderstorm');
    expect(mapWeatherCode(99).icon).toBe('thunderstorm');
  });

  it('falls back to unknown for undocumented codes', () => {
    expect(mapWeatherCode(999)).toEqual({ description: 'Condição desconhecida', icon: 'unknown' });
    expect(mapWeatherCode(-1).icon).toBe('unknown');
  });
});
