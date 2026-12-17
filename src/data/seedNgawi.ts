import type {
  BrandEmblem,
  BrandFrame,
  BrandMotif,
  EggType,
  EggUnit,
  LogoFrameShape,
  PaymentSupport,
  Product,
  Review,
  Store,
  StoreBrandStyle,
} from '../types';
import { NGAWI_DISTRICT_NAMES, getStoreCoordinates } from '../utils/ngawi';

export const EGG_PHOTO_MAP: Record<EggType, string> = {
  'Ayam Ras': '/src/assets/images/egg_ayam_ras_1797079391632.jpg',
  'Ayam Kampung': '/src/assets/images/egg_ayam_kampung_1797079392221.jpg',
  'Telur Ayam Arab': '/src/assets/images/egg_ayam_kampung_1797079392221.jpg',
  'Telur Bebek': '/src/assets/images/egg_bebek_asin_1797079393798.jpg',
  'Telur Asin': '/src/assets/images/egg_bebek_asin_1797079393798.jpg',
  'Telur Puyuh': '/src/assets/images/egg_puyuh_1797079396823.jpg',
  'Telur Omega-3': '/src/assets/images/egg_omega3_1797079394247.jpg',
};

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_ngawi_eggs_showcase_1797079391702.jpg';

export interface RealLogoPreset {
  url: string;
  crop: string;
  scale: number;
  category: 'gold' | 'teak' | 'enamel' | 'kraft' | 'ceramic' | 'farm' | 'eggs';
}

export const REAL_LOGO_PRESETS: RealLogoPreset[] = [
  { url: '/src/assets/images/logo_real_gold_crest_1797080690608.jpg', crop: '50% 49%', scale: 1.48, category: 'gold' },
  { url: '/src/assets/images/logo_real_teak_plaque_1797080691996.jpg', crop: '50% 40%', scale: 3.1, category: 'teak' },
  { url: '/src/assets/images/logo_real_ceramic_seal_1797080690391.jpg', crop: '50% 52%', scale: 1.9, category: 'ceramic' },
  { url: '/src/assets/images/logo_real_enamel_badge_1797080690027.jpg', crop: '50% 50%', scale: 1.42, category: 'enamel' },
  { url: '/src/assets/images/logo_real_kraft_stamp_1797080690327.jpg', crop: '50% 49%', scale: 3.85, category: 'kraft' },
  { url: '/src/assets/images/logo_real_storefront_farm_1797080691897.jpg', crop: '40% 49%', scale: 2.8, category: 'farm' },
  { url: '/src/assets/images/logo_real_gold_crest_1797080690608.jpg', crop: '50% 50%', scale: 2.35, category: 'gold' },
  { url: '/src/assets/images/logo_real_teak_plaque_1797080691996.jpg', crop: '50% 38%', scale: 2.85, category: 'teak' },
  { url: '/src/assets/images/logo_real_enamel_badge_1797080690027.jpg', crop: '50% 50%', scale: 2.1, category: 'enamel' },
  { url: '/src/assets/images/logo_real_ceramic_seal_1797080690391.jpg', crop: '50% 53%', scale: 2.75, category: 'ceramic' },
  { url: '/src/assets/images/logo_real_storefront_farm_1797080691897.jpg', crop: '12% 48%', scale: 2.65, category: 'farm' },
  { url: '/src/assets/images/logo_real_storefront_farm_1797080691897.jpg', crop: '34% 74%', scale: 2.55, category: 'farm' },
  { url: '/src/assets/images/hero_ngawi_eggs_showcase_1797079391702.jpg', crop: '50% 50%', scale: 1.35, category: 'eggs' },
  { url: '/src/assets/images/egg_ayam_ras_1797079391632.jpg', crop: '50% 50%', scale: 1.4, category: 'eggs' },
  { url: '/src/assets/images/egg_ayam_kampung_1797079392221.jpg', crop: '50% 50%', scale: 1.4, category: 'eggs' },
  { url: '/src/assets/images/egg_bebek_asin_1797079393798.jpg', crop: '50% 50%', scale: 1.4, category: 'eggs' },
  { url: '/src/assets/images/egg_puyuh_1797079396823.jpg', crop: '50% 50%', scale: 1.4, category: 'eggs' },
  { url: '/src/assets/images/egg_omega3_1797079394247.jpg', crop: '50% 50%', scale: 1.4, category: 'eggs' },
];

const SARI_BUMI_SIGN_PRESET: RealLogoPreset = {
  url: '/src/assets/images/logo_real_storefront_farm_1797080691897.jpg',
  crop: '62% 14%',
  scale: 2.75,
  category: 'farm',
};

const LOGO_SHAPES: LogoFrameShape[] = ['circle', 'rounded', 'squircle', 'oval'];

const LOGO_RING_COLORS = [
  '#C89328',
  '#5A3E28',
  '#8C6843',
  '#4D6B4F',
  '#4E7A85',
  '#B65A3A',
];

const LOGO_PHOTO_FILTERS = [
  'contrast(1.04) saturate(1.06)',
  'contrast(1.08) sepia(0.14) saturate(1.08)',
  'contrast(1.06) brightness(0.98) saturate(0.92)',
  'contrast(1.05) hue-rotate(-6deg) saturate(1.08)',
  'contrast(1.07) hue-rotate(6deg) saturate(1.05)',
];

export function buildMerchantQrisSvgDataUrl(storeName: string, nmidCode: string): string {
  const safeName = storeName.replace(/[<>&"']/g, '').slice(0, 28);
  // Deterministic 11x11 QR matrix pattern
  let cells = '';
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const inFinderTL = r < 3 && c < 3;
      const inFinderTR = r < 3 && c >= 8;
      const inFinderBL = r >= 8 && c < 3;
      const hash = (r * 31 + c * 17 + safeName.length * 13 + r * c * 7) % 5;
      const filled = inFinderTL || inFinderTR || inFinderBL || hash <= 1;
      if (filled) {
        cells += `<rect x="${26 + c * 14}" y="${48 + r * 14}" width="12" height="12" rx="2" fill="#2D2218"/>`;
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="250" viewBox="0 0 210 250">
    <rect width="210" height="250" rx="14" fill="#FCF9F1" stroke="#E8DFCA" stroke-width="2"/>
    <rect x="0" y="0" width="210" height="36" rx="14" fill="#5A3E28"/>
    <text x="105" y="23" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#FCF9F1">QRIS BELITELUR NGAWI</text>
    ${cells}
    <text x="105" y="220" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#2D2218">${safeName}</text>
    <text x="105" y="236" text-anchor="middle" font-family="monospace" font-size="10" fill="#6E5A47">NMID: ${nmidCode}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface StoreBlueprint {
  name: string;
  kecamatan: string;
  street: string;
  desc: string;
  eggFocus: EggType[];
  payment: PaymentSupport;
}

const STORE_BLUEPRINTS: StoreBlueprint[] = [
  { name: 'Peternakan Sumber Rejeki', kecamatan: 'Ngawi', street: 'Jl. Ahmad Yani', desc: 'Kandang ayam petelur modern pasokan harian pasar Ngawi.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Omah Endog Paron', kecamatan: 'Paron', street: 'Jl. Raya Paron-Ngawi', desc: 'Telur segar langsung dari kandang keluarga Paron sejak 2014.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Bebek Angon Kwadungan', kecamatan: 'Kwadungan', street: 'Jl. Raya Kwadungan', desc: 'Spesialis telur bebek sawah dan telur asin panggang khas Ngawi.', eggFocus: ['Telur Bebek', 'Telur Asin', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Berkah Puyuh Jogorogo', kecamatan: 'Jogorogo', street: 'Jl. Lereng Lawu', desc: 'Budidaya puyuh petelur hawa sejuk kaki Gunung Lawu.', eggFocus: ['Telur Puyuh', 'Ayam Kampung', 'Telur Omega-3'], payment: 'COD' },
  { name: 'Lumbung Telur Geneng', kecamatan: 'Geneng', street: 'Jl. Raya Geneng-Maospati', desc: 'Grosir peti dan tray telur ayam ras untuk toko dan warung.', eggFocus: ['Ayam Ras', 'Telur Asin', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Kampung Asri Ngrambe', kecamatan: 'Ngrambe', street: 'Jl. Raya Ngrambe', desc: 'Ayam kampung umbaran pakan jagung alami lereng Lawu.', eggFocus: ['Ayam Kampung', 'Telur Ayam Arab', 'Telur Omega-3'], payment: 'QRIS' },
  { name: 'Surya Mandiri Mantingan', kecamatan: 'Mantingan', street: 'Jl. Raya Ngawi-Solo', desc: 'Distributor telur harian perbatasan barat Kabupaten Ngawi.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Tani Makmur Karangjati', kecamatan: 'Karangjati', street: 'Jl. Raya Caruban-Ngawi', desc: 'Stok melimpah ayam negeri grade super dan puyuh.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Mekar Jaya Pangkur', kecamatan: 'Pangkur', street: 'Jl. Pangkur-Kwadungan', desc: 'Peternakan bebek petelur pesisir Bengawan Madiun.', eggFocus: ['Telur Bebek', 'Telur Asin', 'Ayam Ras'], payment: 'COD' },
  { name: 'Kandang Mas Widodaren', kecamatan: 'Widodaren', street: 'Jl. Raya Walikukun', desc: 'Telur ayam ras bersih tanpa retak harga bersahabat.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Sejahtera Farm Kedunggalar', kecamatan: 'Kedunggalar', street: 'Jl. Raya Kedunggalar', desc: 'Pemasok telur ayam arab dan omega-3 bernutrisi tinggi.', eggFocus: ['Telur Ayam Arab', 'Telur Omega-3', 'Ayam Ras'], payment: 'Keduanya' },
  { name: 'Pitu Lestari Pitu', kecamatan: 'Pitu', street: 'Jl. Raya Pitu', desc: 'Telur kampung pilihan dan ayam ras segar setiap pagi.', eggFocus: ['Ayam Kampung', 'Ayam Ras', 'Telur Puyuh'], payment: 'COD' },
  { name: 'Sinar Pagi Bringin', kecamatan: 'Bringin', street: 'Jl. Raya Bringin', desc: 'Peternakan rakyat Bringin sedia eceran hingga peti.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Artha Mulia Padas', kecamatan: 'Padas', street: 'Jl. Raya Ngawi-Karangjati', desc: 'Pusat telur ayam negeri dan telur asin asap gurih.', eggFocus: ['Ayam Ras', 'Telur Asin', 'Telur Omega-3'], payment: 'Keduanya' },
  { name: 'Kasreman Agro Egg', kecamatan: 'Kasreman', street: 'Jl. Raya Kasreman', desc: 'Telur segar higienis langsung sortir dari kandang baterai.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Bebek'], payment: 'QRIS' },
  { name: 'Lawu Fresh Sine', kecamatan: 'Sine', street: 'Jl. Raya Sine', desc: 'Telur kampung dan puyuh pegunungan Sine berkualitas prima.', eggFocus: ['Ayam Kampung', 'Telur Puyuh', 'Telur Ayam Arab'], payment: 'Keduanya' },
  { name: 'Kendal Jaya Unggas', kecamatan: 'Kendal', street: 'Jl. Raya Kendal', desc: 'Melayani kiriman tray dan peti ke seluruh Ngawi selatan.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Ayam Kampung'], payment: 'COD' },
  { name: 'Gerih Sentosa Telur', kecamatan: 'Gerih', street: 'Jl. Raya Gerih', desc: 'Telur bebek asin masir kuning berminyak dan ayam ras.', eggFocus: ['Telur Asin', 'Telur Bebek', 'Ayam Ras'], payment: 'Keduanya' },
  { name: 'Jati Wana Karanganyar', kecamatan: 'Karanganyar', street: 'Jl. Raya Karanganyar', desc: 'Peternakan ayam kampung alami utara hutan jati Ngawi.', eggFocus: ['Ayam Kampung', 'Telur Ayam Arab', 'Telur Puyuh'], payment: 'COD' },
  { name: 'Alun-Alun Egg Corner', kecamatan: 'Ngawi', street: 'Jl. Teuku Umar', desc: 'Toko telur pusat kota Ngawi siap antar cepat 20 menit.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Bengawan Farm Ngawi', kecamatan: 'Ngawi', street: 'Jl. Yos Sudarso', desc: 'Telur omega-3 kuning pekat dan ayam arab untuk jamu.', eggFocus: ['Telur Omega-3', 'Telur Ayam Arab', 'Ayam Kampung'], payment: 'QRIS' },
  { name: 'Griya Telur Paron', kecamatan: 'Paron', street: 'Jl. Teguhan Paron', desc: 'Sedia telur ayam ras kiloan dan rak harga peternak.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Dadi Mulyo Geneng', kecamatan: 'Geneng', street: 'Jl. Desa Tepas', desc: 'Kandang bebek angon organik menghasilkan telur biru muda.', eggFocus: ['Telur Bebek', 'Telur Asin', 'Ayam Kampung'], payment: 'COD' },
  { name: 'Citra Unggas Widodaren', kecamatan: 'Widodaren', street: 'Jl. Gendingan', desc: 'Suplier utama bakeri dan rumah makan Ngawi barat.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Rukun Tani Kedunggalar', kecamatan: 'Kedunggalar', street: 'Jl. Jenggrik', desc: 'Gabungan peternak puyuh dan ayam kampung Kedunggalar.', eggFocus: ['Telur Puyuh', 'Ayam Kampung', 'Ayam Ras'], payment: 'Keduanya' },
  { name: 'Sido Muncul Kwadungan', kecamatan: 'Kwadungan', street: 'Jl. Simo Kwadungan', desc: 'Telur asin brebesan versi Ngawi matang sempurna.', eggFocus: ['Telur Asin', 'Telur Bebek', 'Ayam Ras'], payment: 'Keduanya' },
  { name: 'Harmoni Egg Jogorogo', kecamatan: 'Jogorogo', street: 'Jl. Girimulyo', desc: 'Telur ayam arab putih bersih dan ayam kampung pilihan.', eggFocus: ['Telur Ayam Arab', 'Ayam Kampung', 'Telur Omega-3'], payment: 'QRIS' },
  { name: 'Pelita Unggas Ngrambe', kecamatan: 'Ngrambe', street: 'Jl. Cepoko Ngrambe', desc: 'Panen setiap pagi pukul 06.00 WIB, dijamin fresh.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Bintang Timur Karangjati', kecamatan: 'Karangjati', street: 'Jl. Sawo Karangjati', desc: 'Grosir telur peti kayu dan tray plastik siap kirim.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Tirta Sari Pangkur', kecamatan: 'Pangkur', street: 'Jl. Babadan Pangkur', desc: 'Telur bebek segar bahan martabak dan jamu tradisional.', eggFocus: ['Telur Bebek', 'Ayam Kampung', 'Telur Asin'], payment: 'COD' },
  { name: 'Mutiara Telur Mantingan', kecamatan: 'Mantingan', street: 'Jl. Sambirejo', desc: 'Kualitas cangkang tebal tidak mudah pecah di jalan.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Putra Mandiri Padas', kecamatan: 'Padas', street: 'Jl. Munggut Padas', desc: 'Melayani beli ecer butiran hingga partai katering.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Ayam Arab'], payment: 'Keduanya' },
  { name: 'Cahaya Baru Bringin', kecamatan: 'Bringin', street: 'Jl. Sumberbening', desc: 'Peternakan ayam negeri modern sistem closed-house.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Gema Tani Kasreman', kecamatan: 'Kasreman', street: 'Jl. Kiyonten', desc: 'Telur ayam kampung asli dan telur puyuh kupas/mentah.', eggFocus: ['Ayam Kampung', 'Telur Puyuh', 'Telur Bebek'], payment: 'COD' },
  { name: 'Sekar Arum Gerih', kecamatan: 'Gerih', street: 'Jl. Randusongo', desc: 'Telur asin oven tahan 14 hari tanpa pengawet buatan.', eggFocus: ['Telur Asin', 'Telur Bebek', 'Ayam Ras'], payment: 'Keduanya' },
  { name: 'Puncak Lawu Sine', kecamatan: 'Sine', street: 'Jl. Hargosari', desc: 'Telur omega-3 tinggi DHA dari pakan biji rami alami.', eggFocus: ['Telur Omega-3', 'Ayam Kampung', 'Telur Ayam Arab'], payment: 'QRIS' },
  { name: 'Kendal Asri Farm', kecamatan: 'Kendal', street: 'Jl. Majasem Kendal', desc: 'Harga jujur langsung peternak tanpa tengkulak.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Lancar Jaya Pitu', kecamatan: 'Pitu', street: 'Jl. Dumplengan', desc: 'Sedia telur bebek segar dan ayam negeri ukuran besar.', eggFocus: ['Telur Bebek', 'Ayam Ras', 'Telur Asin'], payment: 'COD' },
  { name: 'Nusantara Egg Ngawi', kecamatan: 'Ngawi', street: 'Jl. Panglima Sudirman', desc: 'Toko telur modern pusat kota Ngawi lengkap semua varian.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Wijaya Farm Paron', kecamatan: 'Paron', street: 'Jl. Jambangan Paron', desc: 'Telur ayam arab dan ayam kampung untuk stamina keluarga.', eggFocus: ['Telur Ayam Arab', 'Ayam Kampung', 'Telur Omega-3'], payment: 'Keduanya' },
  { name: 'Rejeki Baru Geneng', kecamatan: 'Geneng', street: 'Jl. Klitik Geneng', desc: 'Stok melimpah siap antar ke rumah atau toko kelontong.', eggFocus: ['Ayam Ras', 'Telur Asin', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Mina Unggas Kwadungan', kecamatan: 'Kwadungan', street: 'Jl. Tirak', desc: 'Bebek petelur pakan keong sawah kuning kemerahan.', eggFocus: ['Telur Bebek', 'Telur Asin', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Anugerah Telur Widodaren', kecamatan: 'Widodaren', street: 'Jl. Kauman Widodaren', desc: 'Telur ayam ras timbangan pas dan sortir ukuran seragam.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Bebek'], payment: 'COD' },
  { name: 'Karya Muda Kedunggalar', kecamatan: 'Kedunggalar', street: 'Jl. Begal', desc: 'Peternak milenial Ngawi dengan standar kebersihan tinggi.', eggFocus: ['Telur Omega-3', 'Ayam Ras', 'Telur Ayam Arab'], payment: 'Keduanya' },
  { name: 'Sari Bumi Jogorogo', kecamatan: 'Jogorogo', street: 'Jl. Macanan', desc: 'Telur kampung umbaran bebas antibiotik dan hormon.', eggFocus: ['Ayam Kampung', 'Telur Omega-3', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Purnama Telur Ngrambe', kecamatan: 'Ngrambe', street: 'Jl. Setono Ngrambe', desc: 'Pusat telur puyuh segar dan telur ayam ras harian.', eggFocus: ['Telur Puyuh', 'Ayam Ras', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Tunas Harapan Karangjati', kecamatan: 'Karangjati', street: 'Jl. Campurasri', desc: 'Penyalur telur peti untuk hajatan dan katering Ngawi.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Serambi Endog Mantingan', kecamatan: 'Mantingan', street: 'Jl. Pengkol Mantingan', desc: 'Telur asin bakar spesial dan ayam ras ecer maupun grosir.', eggFocus: ['Telur Asin', 'Ayam Ras', 'Telur Bebek'], payment: 'QRIS' },
  { name: 'Giri Mulya Karanganyar', kecamatan: 'Karanganyar', street: 'Jl. Sekarjati', desc: 'Telur ayam kampung asli dan ayam arab sehat terjamin.', eggFocus: ['Ayam Kampung', 'Telur Ayam Arab', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Kencana Egg Ngawi', kecamatan: 'Ngawi', street: 'Jl. Trunojoyo', desc: 'Agen telur terpercaya dekat Pasar Besar Ngawi.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Omega-3'], payment: 'Keduanya' },
];

const BRAND_PALETTES = [
  { bg: '#F7E396', fg: '#2D2218', accent: '#C87D18', detail: '#FCF9F1' },
  { bg: '#E7F0EA', fg: '#253D2C', accent: '#6B8E62', detail: '#FCF9F1' },
  { bg: '#F6E5D4', fg: '#4B2818', accent: '#C86D44', detail: '#FFF8ED' },
  { bg: '#E3EEF0', fg: '#1F3A42', accent: '#5A8D96', detail: '#FCF9F1' },
  { bg: '#F3EAD6', fg: '#3E2B1D', accent: '#B88428', detail: '#FFFDF7' },
  { bg: '#EDE6DB', fg: '#33261E', accent: '#8E5B32', detail: '#FAF4E8' },
  { bg: '#FBE8C2', fg: '#422915', accent: '#D49B27', detail: '#FFFBF2' },
  { bg: '#EAE7DC', fg: '#2E3A2B', accent: '#7D6340', detail: '#FCF9F1' },
  { bg: '#F2E0D5', fg: '#4A261B', accent: '#B55B3C', detail: '#FCF9F1' },
  { bg: '#E8EDF2', fg: '#243140', accent: '#567189', detail: '#FCF9F1' },
  { bg: '#F5ECDA', fg: '#3B2C1A', accent: '#A66E24', detail: '#FFFDF8' },
  { bg: '#EBF0E1', fg: '#2D3A22', accent: '#7C944C', detail: '#FCF9F1' },
];

const EMBLEMS: BrandEmblem[] = ['egg', 'barn', 'leaf', 'sun', 'basket', 'crest'];

const BRAND_MOTIFS: BrandMotif[] = [
  'rooster',
  'hen',
  'nest',
  'egg_sun',
  'barn',
  'duck',
  'quail',
  'omega_yolk',
  'wheat_egg',
  'bamboo_basket',
  'mountain_lawu',
  'crate',
  'sunrise_coop',
  'feather_crest',
  'rice_terrace',
  'clover_egg',
  'market_awning',
  'scale_balance',
];

const BRAND_FRAMES: BrandFrame[] = [
  'circle',
  'shield',
  'hexagon',
  'rounded',
  'stamp',
  'arch',
  'oval',
  'crest_box',
];

export function buildRealPhotoLogoStyle(storeName: string, idx: number): StoreBrandStyle {
  const palette = BRAND_PALETTES[idx % BRAND_PALETTES.length];
  const isSariBumi = storeName.toLowerCase().includes('sari bumi');
  const preset = isSariBumi
    ? SARI_BUMI_SIGN_PRESET
    : REAL_LOGO_PRESETS[idx % REAL_LOGO_PRESETS.length];

  // Ensure every store index gets a strictly unique visual combination
  const cycle = Math.floor(idx / REAL_LOGO_PRESETS.length);
  const shape = LOGO_SHAPES[(idx + cycle) % LOGO_SHAPES.length];
  const ringColor = LOGO_RING_COLORS[(idx + cycle * 2) % LOGO_RING_COLORS.length];
  const filter = LOGO_PHOTO_FILTERS[(idx + cycle * 3) % LOGO_PHOTO_FILTERS.length];

  return {
    monogram: makeMonogram(storeName),
    emblem: EMBLEMS[idx % EMBLEMS.length],
    motif: BRAND_MOTIFS[idx % BRAND_MOTIFS.length],
    frame: BRAND_FRAMES[idx % BRAND_FRAMES.length],
    bgColor: palette.bg,
    fgColor: palette.fg,
    accentColor: palette.accent,
    detailColor: palette.detail,
    logoImageUrl: preset.url,
    logoCropPosition: preset.crop,
    logoScale: preset.scale,
    logoFilter: filter,
    logoShape: shape,
    logoRingColor: ringColor,
  };
}

const UNIT_PRICE_CATALOG: Record<EggType, { unit: EggUnit; basePrice: number; label: string }[]> = {
  'Ayam Ras': [
    { unit: 'kg', basePrice: 27000, label: 'Telur Ayam Ras Negeri Segar' },
    { unit: 'tray', basePrice: 49500, label: 'Telur Ayam Ras 1 Tray (30 Butir)' },
    { unit: 'peti', basePrice: 405000, label: 'Telur Ayam Ras Grosir 1 Peti (15 Kg)' },
    { unit: 'butir', basePrice: 2100, label: 'Telur Ayam Ras Eceran' },
  ],
  'Ayam Kampung': [
    { unit: 'butir', basePrice: 3200, label: 'Telur Ayam Kampung Asli' },
    { unit: 'rak', basePrice: 92000, label: 'Telur Ayam Kampung 1 Rak (30 Butir)' },
    { unit: 'kg', basePrice: 54000, label: 'Telur Ayam Kampung Curah' },
  ],
  'Telur Bebek': [
    { unit: 'butir', basePrice: 3000, label: 'Telur Bebek Angon Segar' },
    { unit: 'rak', basePrice: 87000, label: 'Telur Bebek Segar 1 Rak' },
    { unit: 'tray', basePrice: 88000, label: 'Telur Bebek Cangkang Biru 1 Tray' },
  ],
  'Telur Asin': [
    { unit: 'butir', basePrice: 4000, label: 'Telur Asin Masir Matang' },
    { unit: 'rak', basePrice: 114000, label: 'Telur Asin Oven 1 Rak (30 Butir)' },
    { unit: 'tray', basePrice: 39000, label: 'Telur Asin Paket 10 Butir Tray' },
  ],
  'Telur Puyuh': [
    { unit: 'kg', basePrice: 42000, label: 'Telur Puyuh Segar Pilihan' },
    { unit: 'tray', basePrice: 36000, label: 'Telur Puyuh 1 Tray Isi 90 Butir' },
    { unit: 'butir', basePrice: 550, label: 'Telur Puyuh Segar Eceran' },
  ],
  'Telur Omega-3': [
    { unit: 'kg', basePrice: 34500, label: 'Telur Ayam Omega-3 Kuning Pekat' },
    { unit: 'rak', basePrice: 64000, label: 'Telur Omega-3 Premium 1 Rak' },
    { unit: 'butir', basePrice: 2800, label: 'Telur Omega-3 Grade Super' },
  ],
  'Telur Ayam Arab': [
    { unit: 'butir', basePrice: 2700, label: 'Telur Ayam Arab Putih Jamu' },
    { unit: 'rak', basePrice: 78000, label: 'Telur Ayam Arab 1 Rak (30 Butir)' },
    { unit: 'kg', basePrice: 46000, label: 'Telur Ayam Arab Pilihan' },
  ],
};

function makeMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, '').trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function generateSeedData(): {
  stores: Store[];
  products: Product[];
  reviews: Review[];
} {
  const stores: Store[] = [];
  const products: Product[] = [];
  const reviews: Review[] = [];
  const baseTime = Date.now() - 1000 * 60 * 60 * 24 * 14;

  const sampleComments = [
    'Telurnya sangat segar, kuningnya kental dan tidak ada yang retak sampai rumah.',
    'Pengiriman cepat dari kecamatan sebelah, kemasan tray rapi dan aman.',
    'Harga sesuai peternak Ngawi, cocok untuk langganan warung makan saya.',
    'Kualitas konsisten bagus, timbangan pas dan respon penjual ramah.',
    'Telur asinnya masir berminyak, keluarga suka sekali.',
  ];
  const sampleBuyers = ['Ibu Hartini', 'Mas Bagus', 'Mbak Rina', 'Pak Sutrisno', 'Warung Bu Siti', 'Dewi Lestari'];

  STORE_BLUEPRINTS.forEach((bp, idx) => {
    const storeId = `store-${String(idx + 1).padStart(2, '0')}`;
    const sellerId = `seller-seed-${String(idx + 1).padStart(2, '0')}`;
    const districtName = bp.kecamatan || NGAWI_DISTRICT_NAMES[idx % NGAWI_DISTRICT_NAMES.length];
    const rating = Math.round((4.5 + ((idx * 7) % 5) * 0.1) * 10) / 10;
    const reviewCount = 6 + ((idx * 3) % 28);
    const nmid = `ID10260${String(11000 + idx * 37)}`;

    const coords = getStoreCoordinates({
      id: storeId,
      name: bp.name,
      kecamatan: districtName,
    });

    const store: Store = {
      id: storeId,
      sellerId,
      name: bp.name,
      phone: `0812345${String(10000 + idx * 137).slice(-5)}`,
      altPhone: idx % 3 === 0 ? `0857351${String(20000 + idx * 91).slice(-5)}` : undefined,
      streetAddress: bp.street,
      houseNumber: String(10 + ((idx * 7) % 89)),
      kecamatan: districtName,
      description: bp.desc,
      paymentSupport: bp.payment,
      qrisImage:
        bp.payment === 'QRIS' || bp.payment === 'Keduanya'
          ? buildMerchantQrisSvgDataUrl(bp.name, nmid)
          : undefined,
      brandStyle: buildRealPhotoLogoStyle(bp.name, idx),
      lat: coords.lat,
      lng: coords.lng,
      rating,
      reviewCount,
      createdAt: baseTime + idx * 3600000,
    };
    stores.push(store);

    // 3 products per store = 150 products total across 50 Ngawi stores
    bp.eggFocus.forEach((eggType, pIdx) => {
      const variants = UNIT_PRICE_CATALOG[eggType];
      const variant = variants[(idx + pIdx) % variants.length];
      // Slight realistic price variation per store (-4% to +6%)
      const variance = 1 + (((idx + pIdx * 3) % 7) - 3) * 0.015;
      const rawPrice = variant.basePrice * variance;
      const price = Math.max(500, Math.round(rawPrice / 100) * 100);

      // Vary stock: mostly healthy, some low stock (<=10), occasional out-of-stock (0)
      let stock = 24 + ((idx * 11 + pIdx * 7) % 85);
      if ((idx + pIdx) % 17 === 0) stock = 0;
      else if ((idx + pIdx) % 9 === 0) stock = 4 + (idx % 6);

      const minOrderQty =
        variant.unit === 'butir'
          ? stock > 0
            ? Math.min(stock, eggType === 'Telur Puyuh' ? 20 : 6 + ((idx + pIdx) % 3) * 2)
            : 10
          : undefined;

      const productId = `prod-${String(idx + 1).padStart(2, '0')}-${pIdx + 1}`;
      const product: Product = {
        id: productId,
        storeId,
        name: `${variant.label} — ${bp.name.split(' ')[0]}`,
        eggType,
        unit: variant.unit,
        price,
        stock,
        minOrderQty,
        description: `${variant.label} panen harian langsung dari kandang ${bp.name} di Kec. ${districtName}, Kab. Ngawi. Disortir bersih dan dikemas aman.`,
        imageUrl: EGG_PHOTO_MAP[eggType],
        createdAt: baseTime + (2 - pIdx) * 3600000 * 60 + idx * 600000,
      };
      products.push(product);

      const seedRating = (idx + pIdx) % 5 === 0 ? 4 : 5;
      reviews.push({
        id: `rev-${productId}-1`,
        productId,
        storeId,
        orderId: `ord-seed-${idx + 1}-${pIdx + 1}`,
        buyerName: sampleBuyers[(idx + pIdx) % sampleBuyers.length],
        rating: seedRating,
        comment: sampleComments[(idx + pIdx) % sampleComments.length],
        createdAt: baseTime + idx * 1800000 + pIdx * 600000,
      });
      if ((idx + pIdx) % 2 === 0) {
        reviews.push({
          id: `rev-${productId}-2`,
          productId,
          storeId,
          orderId: `ord-seed-${idx + 1}-${pIdx + 1}-b`,
          buyerName: sampleBuyers[(idx + pIdx + 2) % sampleBuyers.length],
          rating: 5,
          comment: sampleComments[(idx + pIdx + 1) % sampleComments.length],
          createdAt: baseTime + idx * 1800000 + pIdx * 900000,
        });
      }
    });
  });

  return { stores, products, reviews };
}
