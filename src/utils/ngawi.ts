export interface NgawiDistrict {
  name: string;
  lat: number;
  lng: number;
  mapX: number; // 0..100 SVG coordinate on Ngawi map
  mapY: number; // 0..100 SVG coordinate on Ngawi map
  postalPrefix: string;
}

export interface NgawiVillage {
  name: string;
  type: 'Desa' | 'Kelurahan';
  latOffset: number;
  lngOffset: number;
}

export const NGAWI_DISTRICTS: NgawiDistrict[] = [
  { name: 'Ngawi', lat: -7.404, lng: 111.446, mapX: 54, mapY: 46, postalPrefix: '63211' },
  { name: 'Paron', lat: -7.456, lng: 111.385, mapX: 42, mapY: 55, postalPrefix: '63253' },
  { name: 'Geneng', lat: -7.489, lng: 111.457, mapX: 56, mapY: 63, postalPrefix: '63271' },
  { name: 'Kwadungan', lat: -7.516, lng: 111.531, mapX: 70, mapY: 70, postalPrefix: '63283' },
  { name: 'Pangkur', lat: -7.462, lng: 111.554, mapX: 74, mapY: 57, postalPrefix: '63282' },
  { name: 'Karangjati', lat: -7.438, lng: 111.617, mapX: 86, mapY: 52, postalPrefix: '63284' },
  { name: 'Bringin', lat: -7.388, lng: 111.608, mapX: 84, mapY: 41, postalPrefix: '63285' },
  { name: 'Padas', lat: -7.424, lng: 111.525, mapX: 69, mapY: 49, postalPrefix: '63281' },
  { name: 'Kasreman', lat: -7.381, lng: 111.519, mapX: 67, mapY: 38, postalPrefix: '63281' },
  { name: 'Jogorogo', lat: -7.529, lng: 111.279, mapX: 25, mapY: 74, postalPrefix: '63262' },
  { name: 'Kendal', lat: -7.549, lng: 111.348, mapX: 35, mapY: 80, postalPrefix: '63261' },
  { name: 'Sine', lat: -7.523, lng: 111.179, mapX: 12, mapY: 73, postalPrefix: '63264' },
  { name: 'Ngrambe', lat: -7.485, lng: 111.224, mapX: 19, mapY: 64, postalPrefix: '63263' },
  { name: 'Widodaren', lat: -7.419, lng: 111.258, mapX: 23, mapY: 47, postalPrefix: '63256' },
  { name: 'Mantingan', lat: -7.379, lng: 111.148, mapX: 8, mapY: 36, postalPrefix: '63257' },
  { name: 'Karanganyar', lat: -7.326, lng: 111.239, mapX: 21, mapY: 24, postalPrefix: '63258' },
  { name: 'Kedunggalar', lat: -7.402, lng: 111.326, mapX: 34, mapY: 44, postalPrefix: '63254' },
  { name: 'Pitu', lat: -7.345, lng: 111.392, mapX: 45, mapY: 29, postalPrefix: '63252' },
  { name: 'Gerih', lat: -7.503, lng: 111.402, mapX: 46, mapY: 67, postalPrefix: '63272' },
];

export const NGAWI_DISTRICT_NAMES = NGAWI_DISTRICTS.map((d) => d.name);

const RAW_VILLAGES_BY_DISTRICT: Record<string, { name: string; type?: 'Desa' | 'Kelurahan' }[]> = {
  Ngawi: [
    { name: 'Karangtengah', type: 'Kelurahan' },
    { name: 'Ketanggi', type: 'Kelurahan' },
    { name: 'Margomulyo', type: 'Kelurahan' },
    { name: 'Pelem', type: 'Kelurahan' },
    { name: 'Banyuurip' },
    { name: 'Beran' },
    { name: 'Grudo' },
    { name: 'Jururejo' },
    { name: 'Kandangan' },
    { name: 'Karangtengah Prandon' },
    { name: 'Kartoharjo' },
    { name: 'Kerek' },
    { name: 'Mangunharjo' },
    { name: 'Ngawi Purba' },
    { name: 'Watualang' },
  ],
  Paron: [
    { name: 'Paron' },
    { name: 'Babadan' },
    { name: 'Dawu' },
    { name: 'Gelung' },
    { name: 'Gentong' },
    { name: 'Jambangan' },
    { name: 'Jeblogan' },
    { name: 'Kebon' },
    { name: 'Kedungputri' },
    { name: 'Ngale' },
    { name: 'Semen' },
    { name: 'Sirigan' },
    { name: 'Teguhan' },
    { name: 'Tempuran' },
  ],
  Geneng: [
    { name: 'Geneng' },
    { name: 'Baderan' },
    { name: 'Dempel' },
    { name: 'Kasreman' },
    { name: 'Kenitren' },
    { name: 'Keraswetan' },
    { name: 'Kersikan' },
    { name: 'Kersoharjo' },
    { name: 'Klampisan' },
    { name: 'Klitik' },
    { name: 'Sidorejo' },
    { name: 'Tambakromo' },
    { name: 'Tepas' },
  ],
  Kwadungan: [
    { name: 'Kwadungan' },
    { name: 'Banget' },
    { name: 'Budug' },
    { name: 'Dinden' },
    { name: 'Jenangan' },
    { name: 'Karangsono' },
    { name: 'Kendung' },
    { name: 'Mojomanis' },
    { name: 'Pojok' },
    { name: 'Purwosari' },
    { name: 'Simo' },
    { name: 'Sumengko' },
    { name: 'Tirak' },
    { name: 'Warukkalong' },
  ],
  Pangkur: [
    { name: 'Pangkur' },
    { name: 'Babadan' },
    { name: 'Gandri' },
    { name: 'Ngompro' },
    { name: 'Paras' },
    { name: 'Pleset' },
    { name: 'Pohkonyal' },
    { name: 'Sumber' },
    { name: 'Waruk Tengah' },
  ],
  Karangjati: [
    { name: 'Karangjati' },
    { name: 'Brangol' },
    { name: 'Campurasri' },
    { name: 'Danguk' },
    { name: 'Dungmiri' },
    { name: 'Gempol' },
    { name: 'Jatipuro' },
    { name: 'Legundi' },
    { name: 'Ploso Lor' },
    { name: 'Puhti' },
    { name: 'Rejomulyo' },
    { name: 'Rejuno' },
    { name: 'Ringinanom' },
    { name: 'Sawo' },
    { name: 'Sembung' },
    { name: 'Sidokerto' },
    { name: 'Sidorejo' },
  ],
  Bringin: [
    { name: 'Bringin' },
    { name: 'Dampit' },
    { name: 'Dero' },
    { name: 'Gandong' },
    { name: 'Kenongorejo' },
    { name: 'Krompol' },
    { name: 'Lego Wetan' },
    { name: 'Mojo' },
    { name: 'Sumberbening' },
    { name: 'Suruh' },
  ],
  Padas: [
    { name: 'Padas' },
    { name: 'Banjaransari' },
    { name: 'Bendo' },
    { name: 'Bintoyo' },
    { name: 'Kedungprahu' },
    { name: 'Kwadungan Lor' },
    { name: 'Munggut' },
    { name: 'Pace' },
    { name: 'Sambiroto' },
    { name: 'Sukowiyono' },
    { name: 'Tambakromo' },
    { name: 'Tungkulrejo' },
  ],
  Kasreman: [
    { name: 'Kasreman' },
    { name: 'Cangakan' },
    { name: 'Gunungsari' },
    { name: 'Jatirejo' },
    { name: 'Karangmalang' },
    { name: 'Kiyonten' },
    { name: 'Lego Kulon' },
    { name: 'Tawun' },
  ],
  Jogorogo: [
    { name: 'Jogorogo' },
    { name: 'Brubuh' },
    { name: 'Dawung' },
    { name: 'Girimulyo' },
    { name: 'Jaten' },
    { name: 'Kletekan' },
    { name: 'Macanan' },
    { name: 'Ngrayudan' },
    { name: 'Soco' },
    { name: 'Talang' },
    { name: 'Tanjungsari' },
    { name: 'Umbulrejo' },
  ],
  Kendal: [
    { name: 'Kendal' },
    { name: 'Dadapan' },
    { name: 'Gayam' },
    { name: 'Karanggupito' },
    { name: 'Karangrejo' },
    { name: 'Majasem' },
    { name: 'Patalan' },
    { name: 'Ploso' },
    { name: 'Sidorejo' },
    { name: 'Simo' },
  ],
  Sine: [
    { name: 'Sine' },
    { name: 'Gendol' },
    { name: 'Girikerto' },
    { name: 'Hargosari' },
    { name: 'Jagir' },
    { name: 'Kauman' },
    { name: 'Ketanggung' },
    { name: 'Kuniran' },
    { name: 'Ngrendeng' },
    { name: 'Pandansari' },
    { name: 'Pocol' },
    { name: 'Sumberejo' },
    { name: 'Sumbersari' },
    { name: 'Tulakan' },
    { name: 'Wonosari' },
  ],
  Ngrambe: [
    { name: 'Ngrambe' },
    { name: 'Babadan' },
    { name: 'Cepoko' },
    { name: 'Giriharjo' },
    { name: 'Hargomulyo' },
    { name: 'Krandegan' },
    { name: 'Manisharjo' },
    { name: 'Mendiro' },
    { name: 'Pucangan' },
    { name: 'Samberejo' },
    { name: 'Setono' },
    { name: 'Sidomulyo' },
    { name: 'Tawangrejo' },
    { name: 'Wakah' },
  ],
  Widodaren: [
    { name: 'Widodaren' },
    { name: 'Banyubiru' },
    { name: 'Gendingan' },
    { name: 'Karangbanyu' },
    { name: 'Kauman' },
    { name: 'Kayutrejo' },
    { name: 'Kedunggudel' },
    { name: 'Sekaralas' },
    { name: 'Sekarputih' },
    { name: 'Sidolaju' },
    { name: 'Sidomakmur' },
    { name: 'Walikukun' },
  ],
  Mantingan: [
    { name: 'Mantingan' },
    { name: 'Jatimulyo' },
    { name: 'Kedungharjo' },
    { name: 'Pakah' },
    { name: 'Pengkol' },
    { name: 'Sambirejo' },
    { name: 'Tambakboyo' },
  ],
  Karanganyar: [
    { name: 'Karanganyar' },
    { name: 'Bangunrejo' },
    { name: 'Gembol' },
    { name: 'Mengger' },
    { name: 'Pandean' },
    { name: 'Sekarjati' },
    { name: 'Sriwedari' },
  ],
  Kedunggalar: [
    { name: 'Kedunggalar' },
    { name: 'Bangunrejo Kidul' },
    { name: 'Begal' },
    { name: 'Gemarang' },
    { name: 'Jatigembol' },
    { name: 'Jenggrik' },
    { name: 'Katikan' },
    { name: 'Kawu' },
    { name: 'Pelangkidul' },
    { name: 'Pelanglor' },
    { name: 'Wonokerto' },
    { name: 'Wonorejo' },
  ],
  Pitu: [
    { name: 'Pitu' },
    { name: 'Bangunrejo Lor' },
    { name: 'Banjarbanggi' },
    { name: 'Cantel' },
    { name: 'Dumplengan' },
    { name: 'Kalang' },
    { name: 'Karanggeneng' },
    { name: 'Ngancar' },
    { name: 'Papungan' },
    { name: 'Selopuro' },
  ],
  Gerih: [
    { name: 'Gerih' },
    { name: 'Guyung' },
    { name: 'Keras Kulon' },
    { name: 'Randusongo' },
    { name: 'Widodaren' },
  ],
};

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export const NGAWI_VILLAGES_BY_DISTRICT: Record<string, NgawiVillage[]> = Object.fromEntries(
  Object.entries(RAW_VILLAGES_BY_DISTRICT).map(([districtName, items]) => [
    districtName,
    items.map((item, idx) => {
      if (idx === 0) {
        return { name: item.name, type: item.type || 'Desa', latOffset: 0, lngOffset: 0 };
      }
      const h = hashString(`${districtName}:${item.name}`);
      // Spread villages up to ~3.2 km radially around district seat inside Ngawi
      const angle = ((h % 360) * Math.PI) / 180;
      const radiusDeg = 0.008 + (((h >>> 9) % 100) / 100) * 0.022;
      return {
        name: item.name,
        type: item.type || 'Desa',
        latOffset: Math.round(Math.sin(angle) * radiusDeg * 100000) / 100000,
        lngOffset: Math.round(Math.cos(angle) * radiusDeg * 100000) / 100000,
      };
    }),
  ])
);

export function getDistrict(name: string): NgawiDistrict {
  return (
    NGAWI_DISTRICTS.find((d) => d.name.toLowerCase() === name.trim().toLowerCase()) ||
    NGAWI_DISTRICTS[0]
  );
}

export function findExactDistrict(name: string): NgawiDistrict | null {
  const clean = name.trim().toLowerCase();
  return NGAWI_DISTRICTS.find((d) => d.name.toLowerCase() === clean) || null;
}

export function getVillagesForDistrict(kecamatan: string): NgawiVillage[] {
  const dist = findExactDistrict(kecamatan);
  if (!dist) return [];
  return NGAWI_VILLAGES_BY_DISTRICT[dist.name] || [];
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
  // Small deterministic street-level scatter (~1.5 km radius) inside the Ngawi kecamatan
  const latOffset = (((hash % 100) / 100) - 0.5) * 0.022;
  const lngOffset = ((((hash >>> 8) % 100) / 100) - 0.5) * 0.022;
  return {
    lat: Math.round((district.lat + latOffset) * 100000) / 100000,
    lng: Math.round((district.lng + lngOffset) * 100000) / 100000,
  };
}

export function getNgawiDestinationCoordinates(input: {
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
    // Street/RT-RW micro-offset (~650 m radius within the village)
    const microLat = (((h % 100) / 100) - 0.5) * 0.009;
    const microLng = ((((h >>> 8) % 100) / 100) - 0.5) * 0.009;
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
  const km = Math.round(rawHaversineKm(from, to) * 1.28 * 10) / 10;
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

export interface NgawiAddressValidationResult {
  valid: boolean;
  reason?: string;
  normalizedKecamatan: string;
  normalizedVillage: string;
  coords: { lat: number; lng: number };
  postalCode: string;
}

const OUTSIDE_NGAWI_REGEX =
  /\b(jakarta|jakpus|jaksel|jakbar|jaktim|jakut|bogor|depok|tangerang|bekasi|bandung|cimahi|garut|tasikmalaya|cirebon|semarang|salatiga|magelang|temanggung|purwokerto|banyumas|tegal|pekalongan|kudus|pati|rembang|blora|cepu|boyolali|klaten|sukoharjo|wonogiri|surakarta|yogyakarta|jogja|jogjakarta|sleman|bantul|gunungkidul|kulonprogo|surabaya|sidoarjo|gresik|lamongan|tuban|mojokerto|jombang|kediri|blitar|tulungagung|trenggalek|malang|batu|pasuruan|probolinggo|lumajang|jember|bondowoso|situbondo|banyuwangi|bangkalan|sampang|pamekasan|sumenep|pacitan|nganjuk|bojonegoro|ponorogo|magetan|caruban|madiun|sragen|denpasar|bali|lombok|medan|palembang|lampung|makassar|manado|balikpapan|samarinda|banjarmasin|pontianak|jayapura|papua|kalimantan|sulawesi|sumatera|jawa barat|jawa tengah|diy|dki|luar kota|luar ngawi)\b/i;

const NGAWI_HIGHWAY_CORRIDOR_REGEX =
  /\b(?:jl\.?|jalan|raya)\s+(?:ngawi\s*[-–/]\s*(?:solo|madiun|maospati|caruban|magetan|sragen|bojonegoro|cepu)|(?:solo|madiun|caruban)\s*[-–/]\s*ngawi)\b/gi;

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
  /\b(jl|jln|jalan|dusun|dsn|dukuh|dk|rt|rw|gang|gg|perum|perumahan|komplek|blok|no|nomor|km|desa|ds|kel|kelurahan|kp|kampung|lingkungan|pasar|terminal|alun|lapangan|masjid|mushola|sd|smp|sma|smk|balai|puskesmas|kantor|toko|warung|sawah|raya|timur|barat|utara|selatan)\b/i;

export function validateNgawiAddress(input: {
  kecamatan: string;
  village?: string;
  address: string;
  requireVillage?: boolean;
}): NgawiAddressValidationResult {
  const dist = findExactDistrict(input.kecamatan || '');
  if (!dist) {
    return {
      valid: false,
      reason: 'Kecamatan tujuan harus termasuk dalam 19 kecamatan resmi Kabupaten Ngawi.',
      normalizedKecamatan: 'Ngawi',
      normalizedVillage: '',
      coords: { lat: NGAWI_DISTRICTS[0].lat, lng: NGAWI_DISTRICTS[0].lng },
      postalCode: NGAWI_DISTRICTS[0].postalPrefix,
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
        reason: `Pilih Desa/Kelurahan resmi yang berada di Kecamatan ${dist.name}, Kab. Ngawi.`,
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
  const coords = getNgawiDestinationCoordinates({
    kecamatan: dist.name,
    village: matchedVillage,
    address: rawAddress,
  });

  if (rawAddress.length < 8) {
    return {
      valid: false,
      reason: 'Alamat detail di Ngawi terlalu singkat. Sertakan nama jalan/dusun, nomor atau RT/RW.',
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
      reason: 'Alamat terdeteksi tidak valid (karakter berulang). Gunakan alamat asli di Kab. Ngawi.',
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
      reason: 'Tulis alamat lengkap minimal 2 kata (contoh: Jl. Ahmad Yani No. 12 atau Dusun Krajan RT 02).',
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
      reason: 'Alamat terdeteksi palsu atau placeholder. Masukkan alamat pengiriman nyata di Kabupaten Ngawi.',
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
      reason: 'Alamat terdeteksi berulang/tidak jelas. Masukkan jalan, dusun, atau patokan nyata di Ngawi.',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Verify 5-digit postal code if included belongs to Kabupaten Ngawi (632xx)
  const postalMatches = rawAddress.match(/\b\d{5}\b/g);
  if (postalMatches && postalMatches.some((code) => !code.startsWith('632'))) {
    return {
      valid: false,
      reason: 'Kode pos di alamat bukan wilayah Kabupaten Ngawi (kode pos Ngawi wajib 632xx).',
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Strip genuine Ngawi highway corridor labels (e.g. "Jl. Raya Ngawi-Solo") before checking external cities
  const addressWithoutHighwayCorridors = rawAddress.replace(NGAWI_HIGHWAY_CORRIDOR_REGEX, ' ');
  const externalMatch = addressWithoutHighwayCorridors.match(OUTSIDE_NGAWI_REGEX);
  if (externalMatch) {
    return {
      valid: false,
      reason: `Alamat menyebut wilayah luar Kabupaten Ngawi ("${externalMatch[0]}"). BeliTelur hanya melayani pengiriman di dalam Kabupaten Ngawi.`,
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Reject explicit mentions of a DIFFERENT Kabupaten/Kota (except Kabupaten Ngawi)
  const otherKabMatch = addressWithoutHighwayCorridors.match(
    /\b(?:kab\.?|kabupaten|kota)\s+([a-z]{3,})/i
  );
  if (otherKabMatch && otherKabMatch[1].toLowerCase() !== 'ngawi') {
    return {
      valid: false,
      reason: `Alamat mengarah ke ${otherKabMatch[0]}, di luar Kabupaten Ngawi.`,
      normalizedKecamatan: dist.name,
      normalizedVillage: matchedVillage,
      coords,
      postalCode: dist.postalPrefix,
    };
  }

  // Anti-spoofing check: detect if buyer picked nearby kecamatan while typing a DIFFERENT Ngawi kecamatan/village
  for (const otherDist of NGAWI_DISTRICTS) {
    if (otherDist.name === dist.name) continue;
    const escapedDist = otherDist.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match explicit "kec. X", "kecamatan X", "desa X", "kel. X"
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

  // Require recognizable Indonesian address structure (street, dusun, RT/RW, village name, house number)
  const hasAddressMarker = VALID_ADDRESS_MARKER_REGEX.test(rawAddress);
  const mentionsVillageOrDistrict =
    rawAddress.toLowerCase().includes(matchedVillage.toLowerCase()) ||
    rawAddress.toLowerCase().includes(dist.name.toLowerCase());
  const hasLetters = /[a-zA-Z]{3,}/.test(rawAddress);

  if (!hasLetters || (!hasAddressMarker && !mentionsVillageOrDistrict)) {
    return {
      valid: false,
      reason: 'Alamat kurang spesifik untuk kurir Ngawi. Sertakan nama jalan (Jl.), Dusun/RT/RW, atau patokan lokasi yang jelas.',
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

