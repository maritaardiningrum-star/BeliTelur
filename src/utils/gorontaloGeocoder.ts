import { estimateDeliveryMinutes } from './marketplace';
import {
  calculateHaversineRoadKm,
  extractStreetForGeocoding,
  getDistrict,
  getGorontaloDestinationCoordinates,
  getStoreCoordinates,
  rawHaversineKm,
} from './gorontalo';

interface GeoPoint {
  lat: number;
  lng: number;
}

interface NominatimItem {
  lat: string;
  lon: string;
  display_name: string;
}

const geoCache = new Map<string, GeoPoint | null>();
const routeCache = new Map<
  string,
  { distanceKm: number; estimatedMinutes: number; source: 'osrm' | 'haversine' }
>();

const GORONTALO_BOUNDS = {
  minLat: 0.42,
  maxLat: 0.90,
  minLng: 122.25,
  maxLng: 123.16,
};

function isInsideGorontaloBounds(pt: GeoPoint): boolean {
  return (
    pt.lat >= GORONTALO_BOUNDS.minLat &&
    pt.lat <= GORONTALO_BOUNDS.maxLat &&
    pt.lng >= GORONTALO_BOUNDS.minLng &&
    pt.lng <= GORONTALO_BOUNDS.maxLng
  );
}

async function queryNominatimGorontalo(
  query: string,
  anchor: GeoPoint,
  maxDistanceKm: number
): Promise<GeoPoint | null> {
  const cleanQ = query.trim();
  if (!cleanQ) return null;
  const cacheKey = `${cleanQ.toLowerCase()}|${anchor.lat.toFixed(3)},${anchor.lng.toFixed(3)}|${maxDistanceKm}`;
  if (geoCache.has(cacheKey)) {
    return geoCache.get(cacheKey) || null;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=id&viewbox=${GORONTALO_BOUNDS.minLng},${GORONTALO_BOUNDS.maxLat},${GORONTALO_BOUNDS.maxLng},${GORONTALO_BOUNDS.minLat}&bounded=1&q=${encodeURIComponent(cleanQ)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BeliTelurGorontalo/1.0' },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as NominatimItem[];
    if (!Array.isArray(data) || data.length === 0) {
      geoCache.set(cacheKey, null);
      return null;
    }

    let best: GeoPoint | null = null;
    let bestDist = Infinity;

    for (const item of data) {
      const lat = Number.parseFloat(item.lat);
      const lng = Number.parseFloat(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const pt = {
        lat: Math.round(lat * 100000) / 100000,
        lng: Math.round(lng * 100000) / 100000,
      };
      if (!isInsideGorontaloBounds(pt)) continue;
      const dist = rawHaversineKm(anchor, pt);
      if (dist <= maxDistanceKm && dist < bestDist) {
        best = pt;
        bestDist = dist;
      }
    }

    if (geoCache.size > 500) geoCache.clear();
    geoCache.set(cacheKey, best);
    return best;
  } catch {
    return null;
  }
}

export function buildStoreGeocodeKey(streetAddress?: string, kecamatan?: string): string {
  return `${(streetAddress || '').trim().toLowerCase()}|${(kecamatan || '').trim().toLowerCase()}`;
}

export async function resolveRealStoreCoordinates(store: {
  id: string;
  name: string;
  streetAddress?: string;
  houseNumber?: string;
  kecamatan: string;
  lat?: number;
  lng?: number;
  geocodedAddressKey?: string;
}): Promise<{ lat: number; lng: number; geocodedAddressKey: string; fromRealGeocode: boolean }> {
  const key = buildStoreGeocodeKey(store.streetAddress, store.kecamatan);
  if (
    store.geocodedAddressKey === key &&
    typeof store.lat === 'number' &&
    typeof store.lng === 'number'
  ) {
    return { lat: store.lat, lng: store.lng, geocodedAddressKey: key, fromRealGeocode: true };
  }

  const district = getDistrict(store.kecamatan);
  const districtCenter = { lat: district.lat, lng: district.lng };
  const streetQuery = extractStreetForGeocoding(store.streetAddress || '');

  if (streetQuery.length >= 4) {
    const exactMatch = await queryNominatimGorontalo(
      `${streetQuery}, ${district.name}, Gorontalo, Indonesia`,
      districtCenter,
      14
    );
    if (exactMatch) {
      return { ...exactMatch, geocodedAddressKey: key, fromRealGeocode: true };
    }

    const regencyMatch = await queryNominatimGorontalo(
      `${streetQuery}, Gorontalo, Indonesia`,
      districtCenter,
      11
    );
    if (regencyMatch) {
      return { ...regencyMatch, geocodedAddressKey: key, fromRealGeocode: true };
    }
  }

  const districtMatch = await queryNominatimGorontalo(
    `${district.name}, ${district.regency}, Gorontalo, Indonesia`,
    districtCenter,
    8
  );
  if (districtMatch) {
    return { ...districtMatch, geocodedAddressKey: key, fromRealGeocode: true };
  }

  const fallback = getStoreCoordinates(store);
  return { ...fallback, geocodedAddressKey: '', fromRealGeocode: false };
}

export async function resolveRealBuyerCoordinates(input: {
  kecamatan: string;
  village?: string;
  address: string;
}): Promise<GeoPoint> {
  const district = getDistrict(input.kecamatan);
  const districtCenter = { lat: district.lat, lng: district.lng };
  const villageName = (input.village || '').trim();

  // 1. Anchor to the real Desa/Kelurahan in OSM inside the selected Gorontalo kecamatan
  let villageAnchor: GeoPoint | null = null;
  if (villageName) {
    villageAnchor =
      (await queryNominatimGorontalo(
        `${villageName}, ${district.name}, Gorontalo, Indonesia`,
        districtCenter,
        14
      )) ||
      (await queryNominatimGorontalo(
        `${villageName}, Gorontalo, Indonesia`,
        districtCenter,
        12
      ));
  }

  const searchAnchor = villageAnchor || districtCenter;
  const maxStreetRadiusKm = villageAnchor ? 8 : 13;

  // 2. Refine to exact street address if Nominatim knows that street near the village/kecamatan
  const streetQuery = extractStreetForGeocoding(input.address || '');
  if (streetQuery.length >= 4) {
    const streetWithVillage = villageName
      ? await queryNominatimGorontalo(
          `${streetQuery}, ${villageName}, Gorontalo, Indonesia`,
          searchAnchor,
          maxStreetRadiusKm
        )
      : null;
    if (streetWithVillage) return streetWithVillage;

    const streetWithKec = await queryNominatimGorontalo(
      `${streetQuery}, ${district.name}, Gorontalo, Indonesia`,
      searchAnchor,
      maxStreetRadiusKm
    );
    if (streetWithKec) return streetWithKec;

    const streetInGorontalo = await queryNominatimGorontalo(
      `${streetQuery}, Gorontalo, Indonesia`,
      searchAnchor,
      Math.min(8, maxStreetRadiusKm)
    );
    if (streetInGorontalo) return streetInGorontalo;
  }

  if (villageAnchor) return villageAnchor;

  const districtSeat = await queryNominatimGorontalo(
    `${district.name}, ${district.regency}, Gorontalo, Indonesia`,
    districtCenter,
    8
  );
  if (districtSeat) return districtSeat;

  return getGorontaloDestinationCoordinates(input);
}

export async function calculateAccurateRouteKm(
  from: GeoPoint,
  to: GeoPoint
): Promise<{ distanceKm: number; estimatedMinutes: number; source: 'osrm' | 'haversine' }> {
  const key = `${from.lat.toFixed(5)},${from.lng.toFixed(5)}->${to.lat.toFixed(5)},${to.lng.toFixed(5)}`;
  const cached = routeCache.get(key);
  if (cached) return cached;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const data = (await res.json()) as {
        code?: string;
        routes?: { distance: number; duration: number }[];
      };
      const route = data?.routes?.[0];
      if (route && typeof route.distance === 'number' && Number.isFinite(route.distance)) {
        const distanceKm = Math.max(0.5, Math.round((route.distance / 1000) * 10) / 10);
        const drivingMinutes = Math.round((route.duration || 0) / 60);
        const estimatedMinutes = Math.max(12, drivingMinutes + 10);
        const result = { distanceKm, estimatedMinutes, source: 'osrm' as const };
        if (routeCache.size > 500) routeCache.clear();
        routeCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Fallback below if OSRM is unreachable
  }

  const distanceKm = calculateHaversineRoadKm(from, to);
  const estimatedMinutes = estimateDeliveryMinutes(distanceKm);
  return { distanceKm, estimatedMinutes, source: 'haversine' };
}
