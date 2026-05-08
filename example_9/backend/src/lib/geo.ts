const EARTH_RADIUS_KM = 6371;

export type LatLon = {
  latitude: number;
  longitude: number;
};

export function haversineDistanceKm(a: LatLon, b: LatLon): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function deriveCityNameFromTimezone(timezone: string | undefined): string | undefined {
  if (!timezone) return undefined;
  const segments = timezone.split('/');
  const last = segments[segments.length - 1];
  if (!last) return undefined;
  const candidate = last.replace(/_/g, ' ').trim();
  if (candidate.length === 0) return undefined;
  if (candidate.toUpperCase() === candidate && candidate.length <= 4) return undefined;
  return candidate;
}
