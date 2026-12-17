import type {
  EggUnit,
  MarketplaceFilters,
  Order,
  Product,
  Review,
  Store,
} from '../types';
import {
  calculateHaversineRoadKm,
  getDistrict,
  getGorontaloDestinationCoordinates,
  getStoreCoordinates,
} from './gorontalo';

export const EGG_TYPES = [
  'Ayam Ras',
  'Ayam Kampung',
  'Telur Bebek',
  'Telur Asin',
  'Telur Puyuh',
  'Telur Omega-3',
  'Telur Ayam Arab',
] as const;

export const EGG_UNITS: EggUnit[] = ['butir', 'kg', 'rak', 'peti'];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateDistanceKm(kecamatanA: string, kecamatanB: string): number {
  const a = getDistrict(kecamatanA);
  const b = getDistrict(kecamatanB);
  if (a.name === b.name) return 1.8;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  // Road winding factor 1.25 for Gorontalo roads
  return Math.round(R * c * 1.25 * 10) / 10;
}

export function calculateOrderDistanceKm(
  store: Pick<Store, 'id' | 'name' | 'kecamatan' | 'lat' | 'lng'>,
  dest: { kecamatan: string; village?: string; address?: string }
): number {
  const from = getStoreCoordinates(store);
  const to = getGorontaloDestinationCoordinates(dest);
  return calculateHaversineRoadKm(from, to);
}

export function calculateShippingCost(
  distanceKm: number,
  unit: EggUnit,
  quantity: number
): number {
  const baseFee = 5000;
  const perKmFee = 1200;
  let weightMultiplier = 1;
  if (unit === 'peti') weightMultiplier = 1.45;
  else if (unit === 'rak') weightMultiplier = 1.15;
  else if (unit === 'kg' && quantity >= 10) weightMultiplier = 1.2;

  const raw = (baseFee + distanceKm * perKmFee) * weightMultiplier;
  return Math.round(raw / 500) * 500;
}

export function estimateDeliveryMinutes(distanceKm: number): number {
  const prepMinutes = 12;
  const travelMinutes = Math.round(distanceKm * 2.4);
  return Math.max(15, prepMinutes + travelMinutes);
}

export interface EnrichedProduct {
  product: Product;
  store: Store;
  distanceKm: number;
}

export function filterAndSortProducts(
  products: Product[],
  stores: Store[],
  filters: MarketplaceFilters
): EnrichedProduct[] {
  const storeMap = new Map(stores.map((s) => [s.id, s]));
  const query = filters.searchQuery.trim().toLowerCase();

  const items: EnrichedProduct[] = [];
  for (const product of products) {
    const store = storeMap.get(product.storeId);
    if (!store) continue;

    if (filters.eggType !== 'Semua' && product.eggType !== filters.eggType) {
      continue;
    }
    if (
      filters.kecamatan !== 'Semua' &&
      store.kecamatan.toLowerCase() !== filters.kecamatan.toLowerCase()
    ) {
      continue;
    }
    if (filters.unit !== 'Semua' && product.unit !== filters.unit) {
      continue;
    }
    if (query) {
      const hay = `${product.name} ${product.eggType} ${store.name} ${store.kecamatan}`.toLowerCase();
      if (!hay.includes(query)) continue;
    }

    const distanceKm = calculateDistanceKm(
      filters.userKecamatan || 'Telaga',
      store.kecamatan
    );
    items.push({ product, store, distanceKm });
  }

  items.sort((a, b) => {
    switch (filters.sortBy) {
      case 'termurah':
        return a.product.price - b.product.price;
      case 'termahal':
        return b.product.price - a.product.price;
      case 'terdekat':
        return a.distanceKm - b.distanceKm;
      case 'terbaru':
      default: {
        const aInStock = a.product.stock > 0 ? 1 : 0;
        const bInStock = b.product.stock > 0 ? 1 : 0;
        if (aInStock !== bInStock) return bInStock - aInStock;
        return b.product.createdAt - a.product.createdAt;
      }
    }
  });

  return items;
}

export interface SellerSummaryStats {
  totalProducts: number;
  outOfStockCount: number;
  lowStockCount: number;
  eggTypesCount: number;
}

export function computeSellerSummary(sellerProducts: Product[]): SellerSummaryStats {
  const outOfStockCount = sellerProducts.filter((p) => p.stock <= 0).length;
  const lowStockCount = sellerProducts.filter((p) => p.stock > 0 && p.stock <= 10).length;
  const eggTypes = new Set(sellerProducts.map((p) => p.eggType));

  return {
    totalProducts: sellerProducts.length,
    outOfStockCount,
    lowStockCount,
    eggTypesCount: eggTypes.size,
  };
}

export function isQrisExpired(order: Order, nowMs: number = Date.now()): boolean {
  if (order.paymentMethod !== 'QRIS') return false;
  if (order.status !== 'Menunggu Pembayaran') return false;
  if (!order.qrisExpiresAt) return false;
  return nowMs > order.qrisExpiresAt;
}

export function canCancelOrder(order: Order): boolean {
  return (
    order.status === 'Menunggu Pembayaran' ||
    order.status === 'Menunggu Konfirmasi'
  );
}

export function formatRemainingTime(targetMs: number, nowMs: number = Date.now()): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getMinOrderQuantity(
  product: Pick<Product, 'unit' | 'minOrderQty'>
): number {
  if (product.unit !== 'butir') return 1;
  return Math.max(1, Math.floor(product.minOrderQty || 1));
}

export function getEggsPerUnit(
  product: Pick<Product, 'unit' | 'eggsPerUnit' | 'eggType'>
): number | null {
  if (product.unit !== 'rak' && product.unit !== 'peti') return null;
  if (typeof product.eggsPerUnit === 'number' && product.eggsPerUnit > 0) {
    return Math.floor(product.eggsPerUnit);
  }
  if (product.unit === 'rak') {
    return product.eggType === 'Telur Puyuh' ? 90 : 30;
  }
  return product.eggType === 'Telur Puyuh' ? 450 : 240;
}

export function getProductRatingStats(
  product: Product,
  store: Store,
  reviews: Review[]
): { rating: number; reviewCount: number; hasOwnReviews: boolean } {
  const ownReviews = reviews.filter((r) => r.productId === product.id);
  if (ownReviews.length > 0) {
    const sum = ownReviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      rating: Math.round((sum / ownReviews.length) * 10) / 10,
      reviewCount: ownReviews.length,
      hasOwnReviews: true,
    };
  }
  return {
    rating: store.rating || 5.0,
    reviewCount: 0,
    hasOwnReviews: false,
  };
}

export type BotTopic = 'stok' | 'harga' | 'pengiriman' | 'kualitas';

export function getChatbotReply(
  topic: BotTopic,
  store: Store,
  product?: Product
): string {
  if (topic === 'stok') {
    if (product) {
      return product.stock > 0
        ? `Halo! Untuk produk ${product.name} di ${store.name}, saat ini tersedia ${product.stock} ${product.unit} siap kirim dari Kec. ${store.kecamatan}.`
        : `Mohon maaf, stok ${product.name} saat ini sedang habis. Silakan cek produk lain dari ${store.name} atau hubungi ${store.phone}.`;
    }
    return `Stok telur di ${store.name} diperbarui setiap pagi langsung dari kandang di Kec. ${store.kecamatan}.`;
  }

  if (topic === 'harga') {
    if (product) {
      return `Harga ${product.name} adalah ${formatRupiah(product.price)} per ${product.unit} — harga stabil langsung dari kandang. Untuk pembelian grosir di wilayah Gorontalo, silakan pesan langsung atau chat kami di ${store.phone}.`;
    }
    return `Harga di ${store.name} langsung dari peternak Desa Pilohayanga & Gorontalo tanpa perantara. Kami mendukung pembayaran ${store.paymentSupport}.`;
  }

  if (topic === 'pengiriman') {
    const houseSuffix = store.houseNumber ? ` No. ${store.houseNumber}` : '';
    return `Pengiriman dilakukan oleh kurir lokal Gorontalo dari ${store.streetAddress}${houseSuffix}, Kec. ${store.kecamatan}. Rata-rata pengiriman ke seluruh wilayah Gorontalo memakan waktu 15–55 menit.`;
  }

  return `Semua telur dari ${store.name} adalah hasil panen harian segar, disortir bersih tanpa retak, dan dikemas aman menggunakan rak/peti pelindung khusus.`;
}
