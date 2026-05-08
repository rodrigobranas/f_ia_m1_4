import { useCallback, useState } from 'react';
import type { GeolocationErrorCode } from '../types';

export type GeolocationCoords = {
  latitude: number;
  longitude: number;
};

export type GeolocationStatus = 'idle' | 'loading' | 'success' | 'error';

export type GeolocationError = {
  code: GeolocationErrorCode;
  message: string;
};

export type UseGeolocationResult = {
  status: GeolocationStatus;
  coords: GeolocationCoords | null;
  error: GeolocationError | null;
  request: () => void;
  reset: () => void;
};

const TIMEOUT_MS = 8000;

export function useGeolocation(): UseGeolocationResult {
  const [status, setStatus] = useState<GeolocationStatus>('idle');
  const [coords, setCoords] = useState<GeolocationCoords | null>(null);
  const [error, setError] = useState<GeolocationError | null>(null);

  const reset = useCallback(() => {
    setStatus('idle');
    setCoords(null);
    setError(null);
  }, []);

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('error');
      setError({
        code: 'unsupported',
        message: 'Geolocalização não é suportada neste navegador.',
      });
      return;
    }
    setStatus('loading');
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setStatus('success');
      },
      (positionError) => {
        const mapped = mapPositionError(positionError);
        setError(mapped);
        setStatus('error');
      },
      { enableHighAccuracy: false, timeout: TIMEOUT_MS, maximumAge: 60_000 },
    );
  }, []);

  return { status, coords, error, request, reset };
}

function mapPositionError(error: GeolocationPositionError): GeolocationError {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return {
        code: 'permission_denied',
        message: 'Permissão de localização negada. Use a busca textual para continuar.',
      };
    case error.POSITION_UNAVAILABLE:
      return {
        code: 'position_unavailable',
        message: 'Não foi possível determinar sua localização. Tente buscar a cidade manualmente.',
      };
    case error.TIMEOUT:
      return {
        code: 'timeout',
        message: 'Tempo esgotado ao obter sua localização. Tente novamente ou use a busca textual.',
      };
    default:
      return {
        code: 'position_unavailable',
        message: 'Falha ao obter sua localização. Use a busca textual.',
      };
  }
}
