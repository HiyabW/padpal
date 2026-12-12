/**
 * @fileoverview Neighborhood geometry: name normalization, distance, nearest-match snapping and search.
 */

export type Neighborhood = {
  id: string;
  name: string;
  metro: 'los-angeles' | 'new-york' | string;
  city: string;
  lat: number;
  lng: number;
};

const EARTH_RADIUS_MILES = 3958.7613;
/**
 * Farthest a map point can be from a neighborhood and still snap to it.
 */
export const SNAP_MAX_MILES = 15;

/**
 * Normalizes a place name for matching: lowercase, `&` as "and", punctuation and extra spaces removed.
 * @param value - Place name.
 * @returns The normalized name.
 */
export function normalizePlace(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Great-circle distance between two coordinates.
 * @param lat1 - First latitude in degrees.
 * @param lng1 - First longitude in degrees.
 * @param lat2 - Second latitude in degrees.
 * @param lng2 - Second longitude in degrees.
 * @returns Distance in miles.
 */
export function haversineMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  /**
   * Converts degrees to radians.
   * @param degrees - Angle in degrees.
   * @returns Angle in radians.
   */
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Finds the neighborhood closest to a point.
 * @param neighborhoods - Candidates.
 * @param lat - Latitude in degrees.
 * @param lng - Longitude in degrees.
 * @returns The nearest neighborhood and its distance, or null when there are none.
 */
export function nearestNeighborhood(
  neighborhoods: Neighborhood[],
  lat: number,
  lng: number
): { neighborhood: Neighborhood; miles: number } | null {
  let best: { neighborhood: Neighborhood; miles: number } | null = null;
  for (const neighborhood of neighborhoods) {
    const miles = haversineMiles(lat, lng, neighborhood.lat, neighborhood.lng);
    if (!best || miles < best.miles) {
      best = { neighborhood, miles };
    }
  }
  return best;
}

/**
 * Searches neighborhoods by name once the query has at least two characters.
 * @param neighborhoods - Candidates.
 * @param query - Search text.
 * @returns Up to six matches.
 */
export function filterNeighborhoods(
  neighborhoods: Neighborhood[],
  query: string
): Neighborhood[] {
  const normalized = normalizePlace(query);
  if (normalized.length < 2) return [];
  return neighborhoods
    .filter((neighborhood) => normalizePlace(neighborhood.name).includes(normalized))
    .slice(0, 6);
}
