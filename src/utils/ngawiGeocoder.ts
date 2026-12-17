import { estimateDeliveryMinutes } from './marketplace';
import {
  calculateHaversineRoadKm,
  extractStreetForGeocoding,
  getDistrict,
  getNgawiDestinationCoordinates,
  getStoreCoordinates,
  rawHaversineKm,
} from './ngawi';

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

const NGAWI_BOUNDS = {
  minLat: -7.65,
  maxLat: -7.22,
  minLng: 111.05,
  maxLng: 111.7,
};

function isInsideNgawiBounds(pt: GeoPoint): boolean {
  return (
    pt.lat >= NGAWI_BOUNDS.minLat &&
    pt.lat <= NGAWI_BOUNDS.maxLat &&
    pt.lng >= NGAWI_BOUNDS.minLng &&
    pt.lng <= NGAWI_BOUNDS.maxLng
  );
}

async function queryNominatimNgawi(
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
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=id&viewbox=${NGAWI_BOUNDS.minLng},${NGAWI_BOUNDS.maxLat},${NGAWI_BOUNDS.maxLng},${NGAWI_BOUNDS.minLat}&bounded=1&q=${encodeURIComponent(cleanQ)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BeliTelurNgawi/1.0' },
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
      if (!isInsideNgawiBounds(pt)) continue;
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
    const exactMatch = await queryNominatimNgawi(
      `${streetQuery}, ${district.name}, Ngawi, Jawa Timur`,
      districtCenter,
      14
    );
    if (exactMatch) {
      return { ...exactMatch, geocodedAddressKey: key, fromRealGeocode: true };
    }

    const countyMatch = await queryNominatimNgawi(
      `${streetQuery}, Ngawi, Jawa Timur`,
      districtCenter,
      11
    );
    if (countyMatch) {
      return { ...countyMatch, geocodedAddressKey: key, fromRealGeocode: true };
    }
  }

  const districtMatch = await queryNominatimNgawi(
    `${district.name}, Ngawi, Jawa Timur`,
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

  // 1. Anchor to the real Desa/Kelurahan in OSM inside the selected kecamatan
  let villageAnchor: GeoPoint | null = null;
  if (villageName) {
    villageAnchor =
      (await queryNominatimNgawi(
        `${villageName}, ${district.name}, Ngawi, Jawa Timur`,
        districtCenter,
        14
      )) ||
      (await queryNominatimNgawi(
        `${villageName}, Ngawi, Jawa Timur`,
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
      ? await queryNominatimNgawi(
          `${streetQuery}, ${villageName}, Ngawi, Jawa Timur`,
          searchAnchor,
          maxStreetRadiusKm
        )
      : null;
    if (streetWithVillage) return streetWithVillage;

    const streetWithKec = await queryNominatimNgawi(
      `${streetQuery}, ${district.name}, Ngawi, Jawa Timur`,
      searchAnchor,
      maxStreetRadiusKm
    );
    if (streetWithKec) return streetWithKec;

    const streetInNgawi = await queryNominatimNgawi(
      `${streetQuery}, Ngawi, Jawa Timur`,
      searchAnchor,
      Math.min(8, maxStreetRadiusKm)
    );
    if (streetInNgawi) return streetInNgawi;
  }

  if (villageAnchor) return villageAnchor;

  const districtSeat = await queryNominatimNgawi(
    `${district.name}, Ngawi, Jawa Timur`,
    districtCenter,
    8
  );
  if (districtSeat) return districtSeat;

  return getNgawiDestinationCoordinates(input);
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
