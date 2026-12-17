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
import { GORONTALO_DISTRICT_NAMES, getStoreCoordinates } from '../utils/gorontalo';

export const EGG_PHOTO_MAP: Record<EggType, string> = {
  'Ayam Ras': '/src/assets/images/products/default-ayam-ras.jpg',
  'Ayam Kampung': '/src/assets/images/products/default-ayam-kampung.jpg',
  'Telur Ayam Arab': '/src/assets/images/products/default-ayam-arab.jpg',
  'Telur Bebek': '/src/assets/images/products/default-bebek.jpg',
  'Telur Asin': '/src/assets/images/products/default-asin.jpg',
  'Telur Puyuh': '/src/assets/images/products/default-puyuh.jpg',
  'Telur Omega-3': '/src/assets/images/products/default-omega3.jpg',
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
    <text x="105" y="23" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#FCF9F1">QRIS BELITELUR GORONTALO</text>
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
  // Peternak Utama Desa Pilohayanga, Kec. Telaga, Kab. Gorontalo
  { name: 'Kandang Ayam Pilohayanga Jaya', kecamatan: 'Telaga', street: 'Dusun I Desa Pilohayanga', desc: 'Kandang ayam petelur Desa Pilohayanga dengan pembaruan stok harian real-time tanpa perlu cek ke kandang.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Peternakan Berkah Pilohayanga', kecamatan: 'Telaga', street: 'Dusun II Desa Pilohayanga', desc: 'Pemasok telur ayam ras segar peternak Pilohayanga dengan harga stabil langsung dari kandang.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Sumber Telur Pilohayanga Barat', kecamatan: 'Telaga', street: 'Jl. Poros Desa Pilohayanga Barat', desc: 'Stok telur ayam negeri dan omega-3 terpantau daring, siap kirim ke warung maupun rumah tangga.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Kandang Mandiri Telaga', kecamatan: 'Telaga', street: 'Jl. Trans Sulawesi Desa Bulila', desc: 'Mitra peternak Kecamatan Telaga melayani eceran hingga peti tanpa perantara tengkulak.', eggFocus: ['Ayam Ras', 'Telur Asin', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Agribisnis Hulawa Farm', kecamatan: 'Telaga', street: 'Jl. Raya Hulawa Telaga', desc: 'Pemesanan telur ayam ras langsung dari kandang Hulawa tanpa antre SMS atau chat manual.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Omega-3'], payment: 'COD' },
  { name: 'Sinar Pagi Dulohupa', kecamatan: 'Telaga', street: 'Dusun III Desa Dulohupa', desc: 'Kandang ayam kampung dan ayam ras segar panen pagi untuk kebutuhan dapur Gorontalo.', eggFocus: ['Ayam Kampung', 'Ayam Ras', 'Telur Ayam Arab'], payment: 'Keduanya' },
  { name: 'Mitra Unggas Mongolato', kecamatan: 'Telaga', street: 'Jl. Desa Mongolato Telaga', desc: 'Pusat grosir rak dan peti telur ayam ras di koridor Telaga-Pilohayanga.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Asin'], payment: 'QRIS' },

  // Kecamatan Sekitar Telaga & Limboto (Kabupaten Gorontalo)
  { name: 'Lumbung Telur Telaga Biru', kecamatan: 'Telaga Biru', street: 'Jl. Raya Pentadio Timur', desc: 'Peternak ayam petelur skala menengah di Telaga Biru dengan stok rak selalu diperbarui.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Pentadio Agro Unggas', kecamatan: 'Telaga Biru', street: 'Jl. Trans Sulawesi Pantungo', desc: 'Sedia telur ayam ras, bebek angon, dan telur asin siap kirim sekitar Danau Limboto.', eggFocus: ['Telur Bebek', 'Telur Asin', 'Ayam Ras'], payment: 'Keduanya' },
  { name: 'Talaga Jaya Farm', kecamatan: 'Talaga Jaya', street: 'Jl. Desa Luwoo Talaga Jaya', desc: 'Stok telur bebek pesisir Danau Limboto dan ayam ras segar setiap hari.', eggFocus: ['Telur Bebek', 'Ayam Ras', 'Telur Asin'], payment: 'COD' },
  { name: 'Berkah Tilango Telur', kecamatan: 'Tilango', street: 'Jl. Desa Ilotidea Tilango', desc: 'Peternakan bebek dan ayam kampung dengan harga stabil langsung dari kandang Tilango.', eggFocus: ['Telur Bebek', 'Ayam Kampung', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Kandang Harapan Limboto', kecamatan: 'Limboto', street: 'Jl. Ahmad A. Wahab Kayubulan', desc: 'Agen dan peternak resmi pusat Limboto menyediakan ayam ras, omega-3, dan ayam kampung.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Sejahtera Farm Hunggaluwa', kecamatan: 'Limboto', street: 'Jl. Jend. Sudirman Hunggaluwa', desc: 'Pemasok telur untuk warung, bakeri, dan katering wilayah Limboto sekitarnya.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Surya Egg Hutuo', kecamatan: 'Limboto', street: 'Jl. Bandara Djalaluddin Hutuo', desc: 'Telur ayam negeri grade super higienis langsung sortir dari kandang baterai.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Ayam Arab'], payment: 'QRIS' },
  { name: 'Limboto Barat Unggas', kecamatan: 'Limboto Barat', street: 'Jl. Trans Sulawesi Desa Huidu', desc: 'Kandang ayam petelur dan puyuh di Limboto Barat dengan info stok transparan.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Yosonegoro Egg Corner', kecamatan: 'Limboto Barat', street: 'Jl. Raya Yosonegoro', desc: 'Telur ayam kampung umbaran dan ayam ras bersih tanpa retak harga bersahabat.', eggFocus: ['Ayam Kampung', 'Ayam Ras', 'Telur Omega-3'], payment: 'COD' },

  // Kecamatan Lain di Kabupaten Gorontalo
  { name: 'Isimu Makmur Farm', kecamatan: 'Tibawa', street: 'Jl. Trans Sulawesi Isimu Raya', desc: 'Sentra telur ayam ras Isimu-Tibawa siap kirim partai kecil hingga peti.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Tibawa Fresh Egg', kecamatan: 'Tibawa', street: 'Jl. Desa Datahu Tibawa', desc: 'Panen setiap pagi pukul 06.00 WITA, menjamin kesegaran telur sampai rumah.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Tabongo Berkah Kandang', kecamatan: 'Tabongo', street: 'Jl. Raya Tabongo Timur', desc: 'Peternak ayam ras dan bebek sawah di Tabongo dengan pemesanan digital langsung.', eggFocus: ['Telur Bebek', 'Ayam Ras', 'Telur Asin'], payment: 'COD' },
  { name: 'Batudaa Agro Telur', kecamatan: 'Batudaa', street: 'Jl. Raya Iluta Batudaa', desc: 'Menyediakan telur bebek cangkang biru dan telur ayam kampung asli Batudaa.', eggFocus: ['Telur Bebek', 'Ayam Kampung', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Pesisir Unggas Batudaa Pantai', kecamatan: 'Batudaa Pantai', street: 'Jl. Trans Pesisir Kayubulan', desc: 'Telur bebek asin masir kuning berminyak dan telur ayam ras kualitas prima.', eggFocus: ['Telur Asin', 'Telur Bebek', 'Ayam Ras'], payment: 'COD' },
  { name: 'Biluhu Lestari Farm', kecamatan: 'Biluhu', street: 'Jl. Raya Biluhu Tengah', desc: 'Telur ayam kampung alami dan ayam arab untuk kebutuhan keluarga & jamu.', eggFocus: ['Ayam Kampung', 'Telur Ayam Arab', 'Ayam Ras'], payment: 'COD' },
  { name: 'Bongomeme Tani Telur', kecamatan: 'Bongomeme', street: 'Jl. Raya Bongohulawa', desc: 'Stok melimpah telur ayam negeri dan puyuh untuk warung sekitar Bongomeme.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Dungaliyo Farm Sentosa', kecamatan: 'Dungaliyo', street: 'Jl. Raya Dungaliyo', desc: 'Peternakan rakyat Dungaliyo dengan kemasan rak pelindung aman di jalan.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Pulubala Raya Egg', kecamatan: 'Pulubala', street: 'Jl. Trans Sulawesi Pulubala', desc: 'Distributor telur ayam ras dan omega-3 jalur tengah Kabupaten Gorontalo.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Boliyohuto Mandiri Unggas', kecamatan: 'Boliyohuto', street: 'Jl. Raya Sidomulyo Boliyohuto', desc: 'Pemasok utama telur ayam ras untuk rumah makan dan kios di Boliyohuto.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Mootilango Segar Farm', kecamatan: 'Mootilango', street: 'Jl. Raya Helumo Mootilango', desc: 'Telur ayam ras dan telur puyuh segar langsung dari peternak Mootilango.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Omega-3'], payment: 'COD' },
  { name: 'Tolangohula Agro Egg', kecamatan: 'Tolangohula', street: 'Jl. Raya Sukamakmur Tolangohula', desc: 'Peternakan ayam petelur modern melayani ecer maupun grosir peti.', eggFocus: ['Ayam Ras', 'Telur Asin', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Asparaga Lestari Telur', kecamatan: 'Asparaga', street: 'Jl. Karya Indah Asparaga', desc: 'Telur ayam kampung umbaran bebas hormon dengan harga langsung kandang.', eggFocus: ['Ayam Kampung', 'Telur Ayam Arab', 'Ayam Ras'], payment: 'COD' },
  { name: 'Bilato Jaya Unggas', kecamatan: 'Bilato', street: 'Jl. Raya Bilato Pesisir', desc: 'Telur bebek segar dan ayam negeri ukuran besar siap kirim cepat.', eggFocus: ['Telur Bebek', 'Ayam Ras', 'Telur Asin'], payment: 'COD' },

  // Kota Gorontalo (Pasar Terdekat dari Desa Pilohayanga / Kec. Telaga)
  { name: 'Dulalowo Egg House', kecamatan: 'Kota Tengah', street: 'Jl. HB Jassin Dulalowo', desc: 'Penyalur resmi telur peternak Pilohayanga & Telaga untuk pelanggan Kota Tengah.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Paguyaman Segar Telur', kecamatan: 'Kota Tengah', street: 'Jl. Palma Paguyaman', desc: 'Stok telur ayam ras dan puyuh terjamin tanpa harus mencari keliling warung.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Sipatana Agro Corner', kecamatan: 'Sipatana', street: 'Jl. Prof. Dr. John Ario Katili Tapa', desc: 'Gerai telur langsung dari peternak perbatasan Telaga-Sipatana dengan harga stabil.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Bulotadaa Farm Hub', kecamatan: 'Sipatana', street: 'Jl. Yusuf Hasiru Bulotadaa', desc: 'Sedia telur ayam ras rak, kiloan, dan butiran untuk kebutuhan harian.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Puyuh'], payment: 'QRIS' },
  { name: 'Kota Utara Poultry', kecamatan: 'Kota Utara', street: 'Jl. Rusli Datau Wangkaditi', desc: 'Melayani pemesanan daring telur ayam ras dan ayam arab tanpa antre.', eggFocus: ['Ayam Ras', 'Telur Ayam Arab', 'Telur Omega-3'], payment: 'Keduanya' },
  { name: 'Dulomo Telur Mandiri', kecamatan: 'Kota Utara', street: 'Jl. Durian Dulomo Selatan', desc: 'Stok selalu tersedia untuk kebutuhan rumah tangga, kue, dan warung makan.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Dungingi Fresh Farm', kecamatan: 'Dungingi', street: 'Jl. Rambutan Tomulabutao', desc: 'Kemitraan kandang Desa Pilohayanga menyediakan telur grade A setiap hari.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Puyuh'], payment: 'Keduanya' },
  { name: 'Libuo Unggas Sentosa', kecamatan: 'Dungingi', street: 'Jl. Membramo Libuo', desc: 'Telur asin oven dan telur ayam kampung asli siap antar cepat.', eggFocus: ['Telur Asin', 'Ayam Kampung', 'Ayam Ras'], payment: 'COD' },
  { name: 'Kota Barat Egg Supply', kecamatan: 'Kota Barat', street: 'Jl. Pangeran Hidayat Buladu', desc: 'Pemasok telur ayam ras dan puyuh wilayah barat Kota Gorontalo.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Dembe Jaya Telur', kecamatan: 'Kota Barat', street: 'Jl. Raja Eyato Dembe I', desc: 'Telur bebek segar bahan martabak dan ayam kampung kualitas pilihan.', eggFocus: ['Telur Bebek', 'Ayam Kampung', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Limba Raya Egg Mart', kecamatan: 'Kota Selatan', street: 'Jl. Panjaitan Limba U I', desc: 'Pusat distribusi telur segar dekat pusat niaga Kota Selatan Gorontalo.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Telur Asin'], payment: 'Keduanya' },
  { name: 'Biawu Telur Nusantara', kecamatan: 'Kota Selatan', street: 'Jl. S. Parman Biawu', desc: 'Harga jujur setara harga kandang tanpa lonjakan harga pasar manual.', eggFocus: ['Ayam Ras', 'Ayam Kampung', 'Telur Puyuh'], payment: 'QRIS' },
  { name: 'Heledulaa Agro Egg', kecamatan: 'Kota Timur', street: 'Jl. Agus Salim Heledulaa', desc: 'Telur omega-3 tinggi DHA dan telur ayam ras cangkang tebal anti pecah.', eggFocus: ['Telur Omega-3', 'Ayam Ras', 'Telur Ayam Arab'], payment: 'Keduanya' },
  { name: 'Moodu Jaya Telur', kecamatan: 'Kota Timur', street: 'Jl. Nani Wartabone Moodu', desc: 'Sedia grosir peti kayu & rak untuk toko kelontong dan hajatan.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Hulonthalangi Egg Shop', kecamatan: 'Hulonthalangi', street: 'Jl. Karel S. Tubun Siendeng', desc: 'Pesan telur online langsung dari mitra peternak Gorontalo selatan.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Asin'], payment: 'COD' },
  { name: 'Dumbo Raya Poultry', kecamatan: 'Dumbo Raya', street: 'Jl. Mayor Dullah Talumolo', desc: 'Stok telur ayam negeri dan bebek asin siap kirim ke area pelabuhan.', eggFocus: ['Ayam Ras', 'Telur Asin', 'Telur Puyuh'], payment: 'Keduanya' },

  // Tambahan Mitra Peternak Khusus Desa Pilohayanga & Koridor Telaga
  { name: 'Kandang Harapan Pilohayanga', kecamatan: 'Telaga', street: 'Dusun III Desa Pilohayanga', desc: 'Kelompok peternak ayam petelur Desa Pilohayanga dengan pasokan segar tiap pagi.', eggFocus: ['Ayam Ras', 'Telur Omega-3', 'Ayam Kampung'], payment: 'Keduanya' },
  { name: 'Tunas Unggas Pilohayanga', kecamatan: 'Telaga', street: 'Jl. Trans Telaga Desa Pilohayanga', desc: 'Stok telur ayam ras dan puyuh langsung terupdate di portal BeliTelur.', eggFocus: ['Ayam Ras', 'Telur Puyuh', 'Telur Bebek'], payment: 'Keduanya' },
  { name: 'Sari Bumi Pilohayanga', kecamatan: 'Telaga', street: 'Dusun II Desa Pilohayanga Barat', desc: 'Telur ayam kampung umbaran dan omega-3 pakan alami Desa Pilohayanga.', eggFocus: ['Ayam Kampung', 'Telur Omega-3', 'Telur Ayam Arab'], payment: 'Keduanya' },
  { name: 'Kencana Egg Gorontalo', kecamatan: 'Telaga', street: 'Jl. Ahmad Yani Desa Luhu Telaga', desc: 'Pusat grosir dan eceran telur segar mitra peternak Desa Pilohayanga & Gorontalo.', eggFocus: ['Ayam Ras', 'Telur Bebek', 'Telur Omega-3'], payment: 'Keduanya' },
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

interface EggCatalogVariant {
  unit: EggUnit;
  basePrice: number;
  label: string;
  eggsPerUnit?: number;
}

const UNIT_PRICE_CATALOG: Record<EggType, EggCatalogVariant[]> = {
  'Ayam Ras': [
    { unit: 'kg', basePrice: 28000, label: 'Telur Ayam Ras Negeri Segar' },
    { unit: 'rak', basePrice: 52000, label: 'Telur Ayam Ras 1 Rak', eggsPerUnit: 30 },
    { unit: 'peti', basePrice: 420000, label: 'Telur Ayam Ras Grosir 1 Peti', eggsPerUnit: 240 },
    { unit: 'butir', basePrice: 2200, label: 'Telur Ayam Ras Eceran' },
  ],
  'Ayam Kampung': [
    { unit: 'butir', basePrice: 3300, label: 'Telur Ayam Kampung Asli' },
    { unit: 'rak', basePrice: 95000, label: 'Telur Ayam Kampung 1 Rak', eggsPerUnit: 30 },
    { unit: 'peti', basePrice: 540000, label: 'Telur Ayam Kampung 1 Peti', eggsPerUnit: 180 },
    { unit: 'kg', basePrice: 55000, label: 'Telur Ayam Kampung Curah' },
  ],
  'Telur Bebek': [
    { unit: 'butir', basePrice: 3100, label: 'Telur Bebek Angon Segar' },
    { unit: 'rak', basePrice: 89000, label: 'Telur Bebek Segar 1 Rak', eggsPerUnit: 30 },
    { unit: 'peti', basePrice: 690000, label: 'Telur Bebek Cangkang Biru 1 Peti', eggsPerUnit: 240 },
  ],
  'Telur Asin': [
    { unit: 'butir', basePrice: 4000, label: 'Telur Asin Masir Matang' },
    { unit: 'rak', basePrice: 115000, label: 'Telur Asin Oven 1 Rak', eggsPerUnit: 30 },
    { unit: 'peti', basePrice: 560000, label: 'Telur Asin Grosir 1 Peti', eggsPerUnit: 150 },
  ],
  'Telur Puyuh': [
    { unit: 'kg', basePrice: 43000, label: 'Telur Puyuh Segar Pilihan' },
    { unit: 'rak', basePrice: 37000, label: 'Telur Puyuh 1 Rak', eggsPerUnit: 90 },
    { unit: 'peti', basePrice: 175000, label: 'Telur Puyuh Grosir 1 Peti', eggsPerUnit: 450 },
    { unit: 'butir', basePrice: 550, label: 'Telur Puyuh Segar Eceran' },
  ],
  'Telur Omega-3': [
    { unit: 'kg', basePrice: 35000, label: 'Telur Ayam Omega-3 Kuning Pekat' },
    { unit: 'rak', basePrice: 65000, label: 'Telur Omega-3 Premium 1 Rak', eggsPerUnit: 24 },
    { unit: 'peti', basePrice: 540000, label: 'Telur Omega-3 Grosir 1 Peti', eggsPerUnit: 210 },
    { unit: 'butir', basePrice: 2800, label: 'Telur Omega-3 Grade Super' },
  ],
  'Telur Ayam Arab': [
    { unit: 'butir', basePrice: 2800, label: 'Telur Ayam Arab Putih Jamu' },
    { unit: 'rak', basePrice: 80000, label: 'Telur Ayam Arab 1 Rak', eggsPerUnit: 30 },
    { unit: 'kg', basePrice: 47000, label: 'Telur Ayam Arab Pilihan' },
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
    'Telurnya sangat segar langsung dari kandang Pilohayanga, kuningnya kental dan aman tanpa retak.',
    'Stoknya langsung terlihat jelas, tidak perlu keliling warung atau telepon kandang lagi.',
    'Harga stabil langsung dari peternak Gorontalo, cocok untuk stok warung makan saya.',
    'Kualitas konsisten bagus, timbangan pas dan respon penjual cepat.',
    'Pengiriman cepat dari Telaga ke Kota Gorontalo, kemasan rak rapi.',
  ];
  const sampleBuyers = ['Ibu Fatma', 'Pak Yusuf', 'Ibu Rahma', 'Warung Bu Halima', 'Mas Hendra', 'Ibu Ningsih'];

  STORE_BLUEPRINTS.forEach((bp, idx) => {
    const storeId = `store-${String(idx + 1).padStart(2, '0')}`;
    const sellerId = `seller-seed-${String(idx + 1).padStart(2, '0')}`;
    const districtName = bp.kecamatan || GORONTALO_DISTRICT_NAMES[idx % GORONTALO_DISTRICT_NAMES.length];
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
      phone: `0812445${String(10000 + idx * 137).slice(-5)}`,
      altPhone: idx % 3 === 0 ? `0852401${String(20000 + idx * 91).slice(-5)}` : undefined,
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

    // 3 products per store = 150 products total across 50 Gorontalo stores
    const packNotes: string[] = [];
    bp.eggFocus.forEach((eggType, pIdx) => {
      const variants = UNIT_PRICE_CATALOG[eggType];
      const variant = variants[(idx + pIdx) % variants.length];
      const variance = 1 + (((idx + pIdx * 3) % 7) - 3) * 0.015;
      const rawPrice = variant.basePrice * variance;
      const price = Math.max(500, Math.round(rawPrice / 100) * 100);

      let stock = 24 + ((idx * 11 + pIdx * 7) % 85);
      if ((idx + pIdx) % 17 === 0) stock = 0;
      else if ((idx + pIdx) % 9 === 0) stock = 4 + (idx % 6);

      const minOrderQty =
        variant.unit === 'butir'
          ? stock > 0
            ? Math.min(stock, eggType === 'Telur Puyuh' ? 20 : 6 + ((idx + pIdx) % 3) * 2)
            : 10
          : undefined;

      const eggsPerUnit =
        variant.unit === 'rak' || variant.unit === 'peti'
          ? variant.eggsPerUnit || (variant.unit === 'rak' ? 30 : 240)
          : undefined;

      if (eggsPerUnit) {
        packNotes.push(`1 ${variant.unit} ${eggType} berisi ${eggsPerUnit} butir`);
      }

      const productId = `prod-${String(idx + 1).padStart(2, '0')}-${pIdx + 1}`;
      const locationLabel = bp.street.toLowerCase().includes('pilohayanga')
        ? `Desa Pilohayanga, Kec. ${districtName}, Gorontalo`
        : `Kec. ${districtName}, Gorontalo`;
      const packDesc = eggsPerUnit
        ? ` Kemasan 1 ${variant.unit} berisi ${eggsPerUnit} butir telur.`
        : '';

      const product: Product = {
        id: productId,
        storeId,
        name: eggsPerUnit
          ? `${variant.label} (${eggsPerUnit} Butir) — ${bp.name.split(' ')[0]}`
          : `${variant.label} — ${bp.name.split(' ')[0]}`,
        eggType,
        unit: variant.unit,
        price,
        stock,
        minOrderQty,
        eggsPerUnit,
        description: `${variant.label} panen harian langsung dari kandang ${bp.name} di ${locationLabel}.${packDesc} Stok terpantau real-time, disortir bersih, dan dikemas aman.`,
        imageUrl: `/src/assets/images/products/${productId}.jpg`,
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

    if (packNotes.length > 0) {
      const uniquePackNotes = Array.from(new Set(packNotes));
      store.description = `${bp.desc} Isi kemasan toko: ${uniquePackNotes.join('; ')}.`;
    }
  });

  return { stores, products, reviews };
}
