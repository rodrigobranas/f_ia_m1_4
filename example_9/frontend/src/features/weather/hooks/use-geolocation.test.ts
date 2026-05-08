import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useGeolocation } from './use-geolocation';

const POSITION_ERROR_CODES = {
  PERMISSION_DENIED: 1,
  POSITION_UNAVAILABLE: 2,
  TIMEOUT: 3,
} as const;

function buildPositionError(code: number): GeolocationPositionError {
  return {
    code,
    message: 'mock',
    PERMISSION_DENIED: POSITION_ERROR_CODES.PERMISSION_DENIED,
    POSITION_UNAVAILABLE: POSITION_ERROR_CODES.POSITION_UNAVAILABLE,
    TIMEOUT: POSITION_ERROR_CODES.TIMEOUT,
  } as GeolocationPositionError;
}

describe('useGeolocation', () => {
  const getCurrentPosition = vi.fn();

  beforeEach(() => {
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    getCurrentPosition.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns coords on success', () => {
    getCurrentPosition.mockImplementation((success: PositionCallback) => {
      success({
        coords: { latitude: -23.55, longitude: -46.63 },
        timestamp: Date.now(),
      } as GeolocationPosition);
    });

    const { result } = renderHook(() => useGeolocation());
    act(() => {
      result.current.request();
    });

    expect(result.current.status).toBe('success');
    expect(result.current.coords).toEqual({ latitude: -23.55, longitude: -46.63 });
    expect(result.current.error).toBeNull();
  });

  it('maps PERMISSION_DENIED', () => {
    getCurrentPosition.mockImplementation(
      (_: PositionCallback, fail: PositionErrorCallback) => {
        fail(buildPositionError(POSITION_ERROR_CODES.PERMISSION_DENIED));
      },
    );

    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.request());

    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('permission_denied');
  });

  it('maps POSITION_UNAVAILABLE', () => {
    getCurrentPosition.mockImplementation(
      (_: PositionCallback, fail: PositionErrorCallback) => {
        fail(buildPositionError(POSITION_ERROR_CODES.POSITION_UNAVAILABLE));
      },
    );

    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.request());

    expect(result.current.error?.code).toBe('position_unavailable');
  });

  it('maps TIMEOUT', () => {
    getCurrentPosition.mockImplementation(
      (_: PositionCallback, fail: PositionErrorCallback) => {
        fail(buildPositionError(POSITION_ERROR_CODES.TIMEOUT));
      },
    );

    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.request());

    expect(result.current.error?.code).toBe('timeout');
  });

  it('reports unsupported when geolocation is not available', () => {
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });

    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.request());

    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('unsupported');
  });
});
