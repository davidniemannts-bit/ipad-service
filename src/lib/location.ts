/** Friedensschule Osnabrück, Hakenstraße 13, 49074 Osnabrück */
export const SCHOOL_LOCATION = { lat: 52.2742497, lng: 8.0426787 };
/** Allowed distance around the school in metres. */
export const SCHOOL_RADIUS_M = 300;

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** True when the measured position is at the school; GPS inaccuracy is tolerated up to 100 m. */
export function isAtSchool(lat: number, lng: number, accuracy = 0) {
  return distanceMeters(SCHOOL_LOCATION, { lat, lng }) - Math.min(Math.max(accuracy, 0), 100) <= SCHOOL_RADIUS_M;
}
