export interface GorontaloDistrict {
  name: string;
  regency: 'Kab. Gorontalo' | 'Kota Gorontalo';
  lat: number;
  lng: number;
  mapX: number; // 0..100 SVG coordinate on Gorontalo map
  mapY: number; // 0..100 SVG coordinate on Gorontalo map
  postalPrefix: string;
}

export interface GorontaloVillage {
  name: string;
  type: 'Desa' | 'Kelurahan';
  latOffset: number;
  lngOffset: number;
}

export const GORONTALO_DISTRICTS: GorontaloDistrict[] = [
  // Fokus Utama: Kecamatan Telaga (lokasi Desa Pilohayanga) & sekitarnya di Kab. Gorontalo
  { name: 'Telaga', regency: 'Kab. Gorontalo', lat: 0.60366, lng: 123.06041, mapX: 74, mapY: 50, postalPrefix: '96181' },
  { name: 'Telaga Biru', regency: 'Kab. Gorontalo', lat: 0.626, lng: 123.046, mapX: 71, mapY: 36, postalPrefix: '96181' },
  { name: 'Talaga Jaya', regency: 'Kab. Gorontalo', lat: 0.579, lng: 123.035, mapX: 69, mapY: 61, postalPrefix: '96181' },
  { name: 'Tilango', regency: 'Kab. Gorontalo', lat: 0.572, lng: 123.012, mapX: 64, mapY: 64, postalPrefix: '96182' },
  { name: 'Limboto', regency: 'Kab. Gorontalo', lat: 0.6286, lng: 122.9783, mapX: 57, mapY: 42, postalPrefix: '96211' },
  { name: 'Limboto Barat', regency: 'Kab. Gorontalo', lat: 0.642, lng: 122.918, mapX: 48, mapY: 37, postalPrefix: '96216' },
  { name: 'Tibawa', regency: 'Kab. Gorontalo', lat: 0.674, lng: 122.848, mapX: 39, mapY: 31, postalPrefix: '96251' },
  { name: 'Tabongo', regency: 'Kab. Gorontalo', lat: 0.562, lng: 122.931, mapX: 50, mapY: 63, postalPrefix: '96261' },
  { name: 'Batudaa', regency: 'Kab. Gorontalo', lat: 0.558, lng: 122.894, mapX: 44, mapY: 66, postalPrefix: '96262' },
  { name: 'Batudaa Pantai', regency: 'Kab. Gorontalo', lat: 0.506, lng: 122.878, mapX: 42, mapY: 81, postalPrefix: '96264' },
  { name: 'Biluhu', regency: 'Kab. Gorontalo', lat: 0.512, lng: 122.796, mapX: 33, mapY: 80, postalPrefix: '96265' },
  { name: 'Bongomeme', regency: 'Kab. Gorontalo', lat: 0.576, lng: 122.828, mapX: 36, mapY: 59, postalPrefix: '96263' },
  { name: 'Dungaliyo', regency: 'Kab. Gorontalo', lat: 0.608, lng: 122.812, mapX: 34, mapY: 49, postalPrefix: '96263' },
  { name: 'Pulubala', regency: 'Kab. Gorontalo', lat: 0.678, lng: 122.754, mapX: 28, mapY: 28, postalPrefix: '96252' },
  { name: 'Boliyohuto', regency: 'Kab. Gorontalo', lat: 0.651, lng: 122.634, mapX: 19, mapY: 41, postalPrefix: '96266' },
  { name: 'Mootilango', regency: 'Kab. Gorontalo', lat: 0.698, lng: 122.622, mapX: 17, mapY: 26, postalPrefix: '96267' },
  { name: 'Tolangohula', regency: 'Kab. Gorontalo', lat: 0.684, lng: 122.526, mapX: 10, mapY: 31, postalPrefix: '96268' },
  { name: 'Asparaga', regency: 'Kab. Gorontalo', lat: 0.724, lng: 122.468, mapX: 7, mapY: 19, postalPrefix: '96269' },
  { name: 'Bilato', regency: 'Kab. Gorontalo', lat: 0.531, lng: 122.646, mapX: 21, mapY: 74, postalPrefix: '96266' },
  // Kota Gorontalo (9 Kecamatan)
  { name: 'Kota Tengah', regency: 'Kota Gorontalo', lat: 0.558, lng: 123.063, mapX: 81, mapY: 57, postalPrefix: '96128' },
  { name: 'Sipatana', regency: 'Kota Gorontalo', lat: 0.581, lng: 123.066, mapX: 82, mapY: 47, postalPrefix: '96124' },
  { name: 'Kota Utara', regency: 'Kota Gorontalo', lat: 0.568, lng: 123.081, mapX: 88, mapY: 53, postalPrefix: '96122' },
  { name: 'Dungingi', regency: 'Kota Gorontalo', lat: 0.551, lng: 123.044, mapX: 76, mapY: 62, postalPrefix: '96139' },
  { name: 'Kota Barat', regency: 'Kota Gorontalo', lat: 0.539, lng: 123.028, mapX: 71, mapY: 69, postalPrefix: '96131' },
  { name: 'Kota Selatan', regency: 'Kota Gorontalo', lat: 0.542, lng: 123.059, mapX: 80, mapY: 66, postalPrefix: '96115' },
  { name: 'Kota Timur', regency: 'Kota Gorontalo', lat: 0.548, lng: 123.079, mapX: 89, mapY: 63, postalPrefix: '96113' },
  { name: 'Hulonthalangi', regency: 'Kota Gorontalo', lat: 0.518, lng: 123.046, mapX: 78, mapY: 78, postalPrefix: '96111' },
  { name: 'Dumbo Raya', regency: 'Kota Gorontalo', lat: 0.516, lng: 123.082, mapX: 90, mapY: 79, postalPrefix: '96118' },
];

export const GORONTALO_DISTRICT_NAMES = GORONTALO_DISTRICTS.map((d) => d.name);

const RAW_VILLAGES_BY_DISTRICT: Record<
  string,
  { name: string; type?: 'Desa' | 'Kelurahan' }[]
> = {
  Telaga: [
    { name: 'Pilohayanga' },
    { name: 'Pilohayanga Barat' },
    { name: 'Bulila' },
    { name: 'Dulohupa' },
    { name: 'Hulawa' },
    { name: 'Luhu' },
    { name: 'Mongolato' },
    { name: 'Dulamayo Selatan' },
    { name: 'Dulamayo Barat' },
  ],
  'Telaga Biru': [
    { name: 'Pantungo' },
    { name: 'Pentadio Timur' },
    { name: 'Pentadio Barat' },
    { name: 'Talumelito' },
    { name: 'Tinelo' },
    { name: 'Tuladenggi' },
    { name: 'Dumati' },
    { name: 'Lupoyo' },
    { name: 'Modelidu' },
    { name: 'Tapaluluo' },
    { name: 'Timuato' },
    { name: 'Tonala' },
    { name: 'Ulapato A' },
    { name: 'Ulapato B' },
    { name: 'Dulamayo Utara' },
  ],
  'Talaga Jaya': [
    { name: 'Luwoo' },
    { name: 'Buhu' },
    { name: 'Bulota' },
    { name: 'Bunggalo' },
    { name: 'Hutadaa' },
  ],
  Tilango: [
    { name: 'Ilotidea' },
    { name: 'Dulomo' },
    { name: 'Lauwonu' },
    { name: 'Tabumela' },
    { name: 'Tenggela' },
    { name: 'Tilote' },
    { name: 'Tinelo' },
    { name: 'Tualango' },
  ],
  Limboto: [
    { name: 'Kayubulan', type: 'Kelurahan' },
    { name: 'Hunggaluwa', type: 'Kelurahan' },
    { name: 'Hepuhulawa', type: 'Kelurahan' },
    { name: 'Bolihuangga', type: 'Kelurahan' },
    { name: 'Bongohulawa', type: 'Kelurahan' },
    { name: 'Dutulanaa', type: 'Kelurahan' },
    { name: 'Hutuo', type: 'Kelurahan' },
    { name: 'Kayumerah', type: 'Kelurahan' },
    { name: 'Tenilo', type: 'Kelurahan' },
    { name: 'Biyonga', type: 'Kelurahan' },
    { name: 'Bulota', type: 'Kelurahan' },
    { name: 'Malahu', type: 'Kelurahan' },
    { name: 'Polohungo' },
    { name: 'Tilihuwa' },
  ],
  'Limboto Barat': [
    { name: 'Huidu' },
    { name: 'Daenaa' },
    { name: 'Haya-Haya' },
    { name: 'Huidu Utara' },
    { name: 'Hutabohu' },
    { name: 'Ombulo' },
    { name: 'Padengo' },
    { name: 'Pone' },
    { name: 'Tunggulo' },
    { name: 'Yosonegoro' },
  ],
  Tibawa: [
    { name: 'Isimu Raya' },
    { name: 'Isimu Selatan' },
    { name: 'Isimu Utara' },
    { name: 'Balahu' },
    { name: 'Botumoputi' },
    { name: 'Buhu' },
    { name: 'Datahu' },
    { name: 'Dunggala' },
    { name: 'Ilomata' },
    { name: 'Iloponu' },
    { name: 'Labanu' },
    { name: 'Molowahu' },
    { name: 'Motilango' },
    { name: 'Reksonegoro' },
    { name: 'Tolotio' },
    { name: 'Ulobua' },
  ],
  Tabongo: [
    { name: 'Tabongo Timur' },
    { name: 'Tabongo Barat' },
    { name: 'Ilomangga' },
    { name: 'Limehe Barat' },
    { name: 'Limehe Timur' },
    { name: 'Limehu' },
    { name: 'Moahudu' },
    { name: 'Motinelo' },
    { name: 'Teratai' },
  ],
  Batudaa: [
    { name: 'Iluta' },
    { name: 'Barakati' },
    { name: 'Bua' },
    { name: 'Dunggala' },
    { name: 'Huntu' },
    { name: 'Ilohungayo' },
    { name: 'Payunga' },
    { name: 'Pilobuhuta' },
  ],
  'Batudaa Pantai': [
    { name: 'Kayubulan' },
    { name: 'Biluhu Timur' },
    { name: 'Bongo' },
    { name: 'Buhudaa' },
    { name: 'Lamu' },
    { name: 'Langgula' },
    { name: 'Lopo' },
    { name: 'Olimoo\'o' },
    { name: 'Tontayuo' },
  ],
  Biluhu: [
    { name: 'Biluhu Tengah' },
    { name: 'Biluhu Barat' },
    { name: 'Botu Boluo' },
    { name: 'Huwongo' },
    { name: 'Lobuto' },
    { name: 'Lobuto Timur' },
    { name: 'Luluo' },
    { name: 'Olimeyala' },
  ],
  Bongomeme: [
    { name: 'Bongohulawa' },
    { name: 'Batu Loreng' },
    { name: 'Batulayar' },
    { name: 'Dulamayo' },
    { name: 'Huntulohulawa' },
    { name: 'Kayumerah' },
    { name: 'Liyodu' },
    { name: 'Liyoto' },
    { name: 'Molanihu' },
    { name: 'Molas' },
    { name: 'Molopatodu' },
    { name: 'Otopade' },
    { name: 'Owalanga' },
    { name: 'Tohupo' },
    { name: 'Upomela' },
  ],
  Dungaliyo: [
    { name: 'Dungaliyo' },
    { name: 'Ambara' },
    { name: 'Ayuhula' },
    { name: 'Bongomeme' },
    { name: 'Botubulowe' },
    { name: 'Duwanga' },
    { name: 'Kaliyoso' },
    { name: 'Momala' },
    { name: 'Pangadaa' },
    { name: 'Pilolalenga' },
  ],
  Pulubala: [
    { name: 'Pulubala' },
    { name: 'Ayumolingo' },
    { name: 'Bakti' },
    { name: 'Bukit Aren' },
    { name: 'Molalahu' },
    { name: 'Molamahu' },
    { name: 'Mulyonegoro' },
    { name: 'Pongongaila' },
    { name: 'Puncak' },
    { name: 'Toyidito' },
    { name: 'Tridharma' },
  ],
  Boliyohuto: [
    { name: 'Sidomulyo' },
    { name: 'Bandung Rejo' },
    { name: 'Bongongoayu' },
    { name: 'Diloniyohu' },
    { name: 'Dulohupa' },
    { name: 'Iloheluma' },
    { name: 'Monggolito' },
    { name: 'Motoduto' },
    { name: 'Parungi' },
    { name: 'Potanga' },
    { name: 'Sidodadi' },
    { name: 'Sidomulya Selatan' },
    { name: 'Tolite' },
  ],
  Mootilango: [
    { name: 'Helumo' },
    { name: 'Huyula' },
    { name: 'Karyamukti' },
    { name: 'Paris' },
    { name: 'Payu' },
    { name: 'Pilomonu' },
    { name: 'Satria' },
    { name: 'Sidomukti' },
    { name: 'Sukamaju' },
    { name: 'Talumopatu' },
  ],
  Tolangohula: [
    { name: 'Sukamakmur' },
    { name: 'Bina Jaya' },
    { name: 'Gandaria' },
    { name: 'Gandasari' },
    { name: 'Himalaya' },
    { name: 'Lakeya' },
    { name: 'Makmur Abadi' },
    { name: 'Margomulya' },
    { name: 'Molohu' },
    { name: 'Ombulo Tango' },
    { name: 'Polohungo' },
    { name: 'Sidoarjo' },
    { name: 'Sukamakmur Utara' },
    { name: 'Tamaila' },
    { name: 'Tamaila Utara' },
  ],
  Asparaga: [
    { name: 'Karya Indah' },
    { name: 'Bihe' },
    { name: 'Bontula' },
    { name: 'Bululi' },
    { name: 'Karya Baru' },
    { name: 'Mohiyolo' },
    { name: 'Olimohulo' },
    { name: 'Pangahu' },
    { name: 'Prima' },
    { name: 'Tiohu' },
  ],
  Bilato: [
    { name: 'Bilato' },
    { name: 'Bumela' },
    { name: 'Ilomata' },
    { name: 'Juriya' },
    { name: 'Lamahu' },
    { name: 'Musyawarah' },
    { name: 'Pelehu' },
    { name: 'Suka Damai' },
    { name: 'Taula\'a' },
    { name: 'Totopo' },
  ],
  'Kota Tengah': [
    { name: 'Dulalowo', type: 'Kelurahan' },
    { name: 'Dulalowo Timur', type: 'Kelurahan' },
    { name: 'Liluwo', type: 'Kelurahan' },
    { name: 'Paguyaman', type: 'Kelurahan' },
    { name: 'Pulubala', type: 'Kelurahan' },
    { name: 'Wumialo', type: 'Kelurahan' },
  ],
  Sipatana: [
    { name: 'Bulotadaa Barat', type: 'Kelurahan' },
    { name: 'Bulotadaa Timur', type: 'Kelurahan' },
    { name: 'Molosipat U', type: 'Kelurahan' },
    { name: 'Tanggikiki', type: 'Kelurahan' },
    { name: 'Tapa', type: 'Kelurahan' },
  ],
  'Kota Utara': [
    { name: 'Wangkaditi Barat', type: 'Kelurahan' },
    { name: 'Wangkaditi Timur', type: 'Kelurahan' },
    { name: 'Dembe II', type: 'Kelurahan' },
    { name: 'Dembe Jaya', type: 'Kelurahan' },
    { name: 'Dulomo Selatan', type: 'Kelurahan' },
    { name: 'Dulomo Utara', type: 'Kelurahan' },
  ],
  Dungingi: [
    { name: 'Tomulabutao', type: 'Kelurahan' },
    { name: 'Tomulabutao Selatan', type: 'Kelurahan' },
    { name: 'Huangobotu', type: 'Kelurahan' },
    { name: 'Libuo', type: 'Kelurahan' },
    { name: 'Tuladenggi', type: 'Kelurahan' },
  ],
  'Kota Barat': [
    { name: 'Buladu', type: 'Kelurahan' },
    { name: 'Buliide', type: 'Kelurahan' },
    { name: 'Dembe I', type: 'Kelurahan' },
    { name: 'Lekobalo', type: 'Kelurahan' },
    { name: 'Molosifat W', type: 'Kelurahan' },
    { name: 'Pilolodaa', type: 'Kelurahan' },
    { name: 'Tenilo', type: 'Kelurahan' },
  ],
  'Kota Selatan': [
    { name: 'Biawao', type: 'Kelurahan' },
    { name: 'Biawu', type: 'Kelurahan' },
    { name: 'Limba B', type: 'Kelurahan' },
    { name: 'Limba U I', type: 'Kelurahan' },
    { name: 'Limba U II', type: 'Kelurahan' },
  ],
  'Kota Timur': [
    { name: 'Heledulaa Selatan', type: 'Kelurahan' },
    { name: 'Heledulaa Utara', type: 'Kelurahan' },
    { name: 'Ipilo', type: 'Kelurahan' },
    { name: 'Moodu', type: 'Kelurahan' },
    { name: 'Padebuolo', type: 'Kelurahan' },
    { name: 'Tamalate', type: 'Kelurahan' },
  ],
  Hulonthalangi: [
    { name: 'Donggala', type: 'Kelurahan' },
    { name: 'Pohe', type: 'Kelurahan' },
    { name: 'Siendeng', type: 'Kelurahan' },
    { name: 'Tanjung Kramat', type: 'Kelurahan' },
    { name: 'Tenda', type: 'Kelurahan' },
  ],
  'Dumbo Raya': [
    { name: 'Botu', type: 'Kelurahan' },
    { name: 'Bugis', type: 'Kelurahan' },
    { name: 'Leato Selatan', type: 'Kelurahan' },
    { name: 'Leato Utara', type: 'Kelurahan' },
    { name: 'Talumolo', type: 'Kelurahan' },
  ],
};

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export const GORONTALO_VILLAGES_BY_DISTRICT: Record<string, GorontaloVillage[]> = Object.fromEntries(
  Object.entries(RAW_VILLAGES_BY_DISTRICT).map(([districtName, items]) => [
    districtName,
    items.map((item, idx) => {
      if (idx === 0) {
        return { name: item.name, type: item.type || 'Desa', latOffset: 0, lngOffset: 0 };
      }
      const h = hashString(`${districtName}:${item.name}`);
      // Spread villages up to ~2.8 km radially around district seat inside Gorontalo
      const angle = ((h % 360) * Math.PI) / 180;
      const radiusDeg = 0.006 + (((h >>> 9) % 100) / 100) * 0.018;
      return {
        name: item.name,
        type: item.type || 'Desa',
        latOffset: Math.round(Math.sin(angle) * radiusDeg * 100000) / 100000,
        lngOffset: Math.round(Math.cos(angle) * radiusDeg * 100000) / 100000,
      };
    }),
  ])
);

export function getDistrict(name: string): GorontaloDistrict {
  return (
    GORONTALO_DISTRICTS.find((d) => d.name.toLowerCase() === name.trim().toLowerCase()) ||
    GORONTALO_DISTRICTS[0]
  );
}

export function findExactDistrict(name: string): GorontaloDistrict | null {
  const clean = name.trim().toLowerCase();
  return GORONTALO_DISTRICTS.find((d) => d.name.toLowerCase() === clean) || null;
}

export function getVillagesForDistrict(kecamatan: string): GorontaloVillage[] {
  const dist = findExactDistrict(kecamatan);
  if (!dist) return [];
  return GORONTALO_VILLAGES_BY_DISTRICT[dist.name] || [];
}

export function getStoreCoordinates(store: {
  id: string;
  name: string;
  kecamatan: string;
  lat?: number;
  lng?: number;
}): { lat: number; lng: number } {
  if (typeof store.lat === 'number' && typeof store.lng === 'number') {
    return { lat: store.lat, lng: store.lng };
  }
  const district = getDistrict(store.kecamatan);
  const hash = hashString(`${store.id}-${store.name}`);
  // Small deterministic street-level scatter (~1.2 km radius) inside the Gorontalo kecamatan
  const latOffset = (((hash % 100) / 100) - 0.5) * 0.018;
  const lngOffset = ((((hash >>> 8) % 100) / 100) - 0.5) * 0.018;
  return {
    lat: Math.round((district.lat + latOffset) * 100000) / 100000,
    lng: Math.round((district.lng + lngOffset) * 100000) / 100000,
  };
}

export function getGorontaloDestinationCoordinates(input: {
  kecamatan: string;
  village?: string;
  address?: string;
}): { lat: number; lng: number } {
  const district = getDistrict(input.kecamatan);
  const villages = getVillagesForDistrict(district.name);
  const matchedVillage = input.village
    ? villages.find((v) => v.name.toLowerCase() === input.village!.trim().toLowerCase())
    : undefined;

  let lat = district.lat + (matchedVillage?.latOffset || 0);
  let lng = district.lng + (matchedVillage?.lngOffset || 0);

  if (input.address?.trim()) {
    const cleanAddr = input.address.trim().toLowerCase().replace(/\s+/g, ' ');
    const h = hashString(`${district.name}:${matchedVillage?.name || ''}:${cleanAddr}`);
    // Street/RT-RW micro-offset (~600 m radius within the village)
    const microLat = (((h % 100) / 100) - 0.5) * 0.008;
    const microLng = ((((h >>> 8) % 100) / 100) - 0.5) * 0.008;
    lat += microLat;
    lng += microLng;
  }

  return {
    lat: Math.round(lat * 100000) / 100000,
    lng: Math.round(lng * 100000) / 100000,
  };
}

export function rawHaversineKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function extractStreetForGeocoding(address: string): string {
  const cleaned = address
    .replace(/\b(?:no\.?|nomor)\s*[a-z0-9/-]+/gi, ' ')
    .replace(/\b(?:rt|rw)\.?\s*\d+(?:\s*[/,-]\s*\d+)?/gi, ' ')
    .replace(/\b(?:blok|kav\.?|gang|gg\.?)\s*[a-z0-9/-]+/gi, ' ')
    .replace(/\b(?:kode\s*pos)\s*\d+/gi, ' ')
    .replace(/\b(?:kec\.?|kecamatan|kab\.?|kabupaten|kel\.?|kelurahan|desa|ds\.?)\s+[a-z0-9\s.-]+/gi, ' ')
    .replace(/\bjl\.?\s*/gi, 'Jalan ')
    .replace(/\bjln\.?\s*/gi, 'Jalan ')
    .replace(/\s+/g, ' ')
    .trim();

  // Prefer explicit "Jalan ..." segment before comma if present
  const jalanMatch = cleaned.match(/\bJalan\s+[^,]{2,40}/i);
  if (jalanMatch) {
    return jalanMatch[0].replace(/,+$/g, '').trim();
  }
  return cleaned.replace(/[,]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function calculateHaversineRoadKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): number {
  const km = Math.round(rawHaversineKm(from, to) * 1.26 * 10) / 10;
  return Math.max(0.6, km);
}

export function buildStoreGoogleMapsUrl(store: {
  id: string;
  name: string;
  streetAddress?: string;
  houseNumber?: string;
  kecamatan: string;
  lat?: number;
  lng?: number;
}): string {
  const { lat, lng } = getStoreCoordinates(store);
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export interface GorontaloAddressValidationResult {
  valid: boolean;
  reason?: string;
  normalizedKecamatan: string;
  normalizedVillage: string;
  coords: { lat: number; lng: number };
  postalCode: string;
}

const OUTSIDE_GORONTALO_REGEX =
  /\b(jakarta|jakpus|jaksel|jakbar|jaktim|jakut|bogor|depok|tangerang|bekasi|bandung|cimahi|garut|tasikmalaya|cirebon|semarang|salatiga|magelang|temanggung|purwokerto|banyumas|tegal|pekalongan|kudus|pati|rembang|blora|cepu|boyolali|klaten|sukoharjo|wonogiri|surakarta|yogyakarta|jogja|jogjakarta|sleman|bantul|gunungkidul|kulonprogo|surabaya|sidoarjo|gresik|lamongan|tuban|mojokerto|jombang|kediri|blitar|tulungagung|trenggalek|malang|batu|pasuruan|probolinggo|lumajang|jember|bondowoso|situbondo|banyuwangi|ngawi|paron|geneng|mantingan|jogorogo|madiun|magetan|ponorogo|pacitan|nganjuk|bojonegoro|sragen|denpasar|bali|lombok|medan|palembang|lampung|makassar|manado|bitung|tomohon|kotamobagu|minahasa|palu|donggala|kendari|mamuju|balikpapan|samarinda|banjarmasin|pontianak|jayapura|papua|kalimantan|jawa barat|jawa tengah|jawa timur|sulawesi selatan|sulawesi utara|sulawesi tengah|sulawesi tenggara|sumatera|diy|dki|luar kota|luar gorontalo)\b/i;

const GORONTALO_HIGHWAY_CORRIDOR_REGEX =
  /\b(?:jl\.?|jalan|raya)\s+(?:trans\s+sulawesi|gorontalo\s*[-–/]\s*(?:limboto|telaga|isimu|marisa|kwandang|suwawa)|(?:limboto|telaga|isimu)\s*[-–/]\s*(?:gorontalo|telaga|limboto))\b/gi;

const FAKE_GIBBERISH_TOKENS = new Set([
  'asdf',
  'asdfg',
  'asdfgh',
  'qwer',
  'qwerty',
  'zxcv',
  'zxcvb',
  'test',
  'testing',
  'coba',
  'cobacoba',
  'palsu',
  'fake',
  'dummy',
  'ngasal',
  'asal',
  'rahasia',
  'kosong',
  'tidak ada',
  'tidak tahu',
  'unknown',
  'anonim',
  'none',
  'null',
  'xxx',
  'xxxx',
  'abcd',
  'abcde',
  '1234',
  '12345',
  '123456',
]);

const VALID_ADDRESS_MARKER_REGEX =
  /\b(jl|jln|jalan|dusun|dsn|dukuh|rt|rw|gang|gg|perum|perumahan|komplek|blok|no|nomor|km|desa|ds|kel|kelurahan|kp|kampung|lingkungan|pasar|terminal|lapangan|masjid|mushola|sd|smp|sma|smk|balai|puskesmas|kantor|toko|warung|kandang|raya|timur|barat|utara|selatan|pilohayanga|telaga|limboto|gorontalo|trans)\b/i;

export function validateGorontaloAddress(input: {
  kecamatan: string;
  village?: string;
  address: string;
  requireVillage?: boolean;
}): GorontaloAddressValidationResult {
  const dist = findExactDistrict(input.kecamatan || '');
  if (!dist) {
    return {
      valid: false,
      reason: 'Kecamatan tujuan harus termasuk dalam wilayah resmi Gorontalo (Kabupaten & Kota Gorontalo).',
      normalizedKecamatan: 'Telaga',
      normalizedVillage: 'Pilohayanga',
      coords: { lat: GORONTALO_DISTRICTS[0].lat, lng: GORONTALO_DISTRICTS[0].lng },
      postalCode: GORONTALO_DISTRICTS[0].postalPrefix,
    };
  }

  const villages = getVillagesForDistrict(dist.name);
  const requireVillage = input.requireVillage !== false;
  let matchedVillage = villages[0]?.name || dist.name;

  if (requireVillage) {
    const cleanVillage = (input.village || '').trim().toLowerCase();
    const found = villages.find((v) => v.name.toLowerCase() === cleanVillage);
    if (!found) {
      return {
        valid: false,
        reason: `Pilih Desa/Kelurahan resmi yang berada di Kecamatan ${dist.name}, ${dist.regency}.`,
        normalizedKecamatan: dist.name,
        normalizedVillage: '',
        coords: { lat: dist.lat, lng: dist.lng },
        postalCode: dist.postalPrefix,
      };
    }
    matchedVillage = found.name;
  } else if (input.village?.trim()) {
    const found = villages.find(
      (v) => v.name.toLowerCase() === input.village!.trim().toLowerCase()
    );
    if (found) matchedVillage = found.name;
  }

  const rawAddress = (input.address || '').trim();
  const coords = getGorontaloDestinationCoordinates({
    kecamatan: dist.name,
    village: matchedVillage,
    address: rawAddress,
  });

  if (rawAddress.length < 8) {
    return {
      valid: false,
      reason: 'Alamat detail di Gorontalo terlalu singkat. Sertakan nama jalan/dusun, nomor atau RT/RW.',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Reject keyboard-mashing / repeated character patterns (e.g. "aaaaaaa", "111111")
  if (/(.)\1{4,}/i.test(rawAddress)) {
    return {
      valid: false,
      reason: 'Alamat terdeteksi tidak valid (karakter berulang). Gunakan alamat asli di Gorontalo.',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  const normalizedWords = rawAddress
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (normalizedWords.length < 2) {
    return {
      valid: false,
      reason: 'Tulis alamat lengkap minimal 2 kata (contoh: Jl. Trans Sulawesi No. 12 atau Dusun I Pilohayanga RT 02).',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  if (
    normalizedWords.some((w) => FAKE_GIBBERISH_TOKENS.has(w)) ||
    /alamat palsu|tidak tahu|asal asalan/i.test(rawAddress)
  ) {
    return {
      valid: false,
      reason: 'Alamat terdeteksi palsu atau placeholder. Masukkan alamat pengiriman nyata di Gorontalo.',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Reject repeated identical words like "jalan jalan jalan"
  const uniqueWords = new Set(normalizedWords);
  if (uniqueWords.size <= 1) {
    return {
      valid: false,
      reason: 'Alamat terdeteksi berulang/tidak jelas. Masukkan jalan, dusun, atau patokan nyata di Gorontalo.',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Verify 5-digit postal code if included belongs to Gorontalo (96xxx)
  const postalMatches = rawAddress.match(/\b\d{5}\b/g);
  if (postalMatches && postalMatches.some((code) => !code.startsWith('96'))) {
    return {
      valid: false,
      reason: 'Kode pos di alamat bukan wilayah Gorontalo (kode pos Gorontalo wajib 96xxx).',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Strip genuine Gorontalo highway corridor labels before checking external cities
  const addressWithoutHighwayCorridors = rawAddress.replace(GORONTALO_HIGHWAY_CORRIDOR_REGEX, ' ');
  const externalMatch = addressWithoutHighwayCorridors.match(OUTSIDE_GORONTALO_REGEX);
  if (externalMatch) {
    return {
      valid: false,
      reason: `Alamat menyebut wilayah luar Gorontalo ("${externalMatch[0]}"). BeliTelur hanya melayani pengiriman di wilayah Gorontalo.`,
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Reject explicit mentions of a DIFFERENT Kabupaten/Kota (except Gorontalo)
  const otherKabMatch = addressWithoutHighwayCorridors.match(
    /\b(?:kab\.?|kabupaten|kota)\s+([a-z]{3,})/i
  );
  if (otherKabMatch && otherKabMatch[1].toLowerCase() !== 'gorontalo') {
    return {
      valid: false,
      reason: `Alamat mengarah ke ${otherKabMatch[0]}, di luar wilayah Gorontalo.`,
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Anti-spoofing check: detect if buyer picked nearby kecamatan while typing a DIFFERENT Gorontalo kecamatan
  for (const otherDist of GORONTALO_DISTRICTS) {
    if (otherDist.name === dist.name) continue;
    const escapedDist = otherDist.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const explicitOtherDist = new RegExp(
      `\\b(?:kec\\.?|kecamatan|desa|ds\\.?|kel\\.?|kelurahan)\\s+${escapedDist}\\b`,
      'i'
    );
    if (
      explicitOtherDist.test(addressWithoutHighwayCorridors) &&
      matchedVillage.toLowerCase() !== otherDist.name.toLowerCase()
    ) {
      return {
        valid: false,
        reason: `Alamat menyebut wilayah "${otherDist.name}", tidak sesuai dengan Kecamatan ${dist.name} yang dipilih. Pilih kecamatan yang sesuai agar jarak ongkir akurat.`,
        normalizedKecamatan: dist.name,
        normalizedVillage: matchedVillage,
        coords,
        postalCode: dist.postalPrefix,
      };
    }
  }

  const hasAddressMarker = VALID_ADDRESS_MARKER_REGEX.test(rawAddress);
  const mentionsVillageOrDistrict =
    rawAddress.toLowerCase().includes(matchedVillage.toLowerCase()) ||
    rawAddress.toLowerCase().includes(dist.name.toLowerCase());
  const hasLetters = /[a-zA-Z]{3,}/.test(rawAddress);

  if (!hasLetters || (!hasAddressMarker && !mentionsVillageOrDistrict)) {
    return {
      valid: false,
      reason: 'Alamat kurang spesifik untuk kurir Gorontalo. Sertakan nama jalan (Jl.), Dusun/RT/RW, atau patokan lokasi yang jelas.',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  return {
    valid: true,
    normalizedKecamatan: dist.name,
    normalizedVillage: matchedVillage,
    coords,
    postalCode: dist.postalPrefix,
  };
}
