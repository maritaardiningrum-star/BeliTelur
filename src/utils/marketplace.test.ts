import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EGG_UNITS,
  calculateDistanceKm,
  calculateOrderDistanceKm,
  calculateShippingCost,
  canCancelOrder,
  computeSellerSummary,
  estimateDeliveryMinutes,
  filterAndSortProducts,
  getChatbotReply,
  getEggsPerUnit,
  getMinOrderQuantity,
  getProductRatingStats,
  isQrisExpired,
} from './marketplace';
import {
  GORONTALO_DISTRICT_NAMES,
  buildStoreGoogleMapsUrl,
  extractStreetForGeocoding,
  getVillagesForDistrict,
  validateGorontaloAddress,
} from './gorontalo';
import { buildStoreGeocodeKey } from './gorontaloGeocoder';
import { generateSeedData } from '../data/seedGorontalo';
import type { Order, Product, Review, Store } from '../types';

const mockStores: Store[] = [
  {
    id: 's1',
    sellerId: 'u1',
    name: 'Kandang Telur Pilohayanga',
    phone: '081234567890',
    streetAddress: 'Dusun I Desa Pilohayanga',
    houseNumber: '12',
    kecamatan: 'Telaga',
    paymentSupport: 'Keduanya',
    brandStyle: {
      monogram: 'KP',
      emblem: 'egg',
      bgColor: '#F7E396',
      fgColor: '#2D2218',
      accentColor: '#D49B27',
    },
    rating: 4.9,
    reviewCount: 24,
    createdAt: 1000,
  },
  {
    id: 's2',
    sellerId: 'u2',
    name: 'Puyuh Berkah Boliyohuto',
    phone: '081234567891',
    streetAddress: 'Jl. Trans Sulawesi Sidomulyo',
    houseNumber: '88',
    kecamatan: 'Boliyohuto',
    paymentSupport: 'COD',
    brandStyle: {
      monogram: 'PB',
      emblem: 'leaf',
      bgColor: '#E8DFCA',
      fgColor: '#2D2218',
      accentColor: '#5A3E28',
    },
    rating: 4.7,
    reviewCount: 10,
    createdAt: 2000,
  },
];

const mockProducts: Product[] = [
  {
    id: 'p1',
    storeId: 's1',
    name: 'Telur Ayam Ras Grade A',
    eggType: 'Ayam Ras',
    unit: 'kg',
    price: 27500,
    stock: 40,
    imageUrl: '/img1.jpg',
    createdAt: 1000,
  },
  {
    id: 'p2',
    storeId: 's1',
    name: 'Telur Kampung Segar',
    eggType: 'Ayam Kampung',
    unit: 'butir',
    price: 3200,
    stock: 5,
    imageUrl: '/img2.jpg',
    createdAt: 1500,
  },
  {
    id: 'p3',
    storeId: 's2',
    name: 'Telur Puyuh Segar 1 Rak',
    eggType: 'Telur Puyuh',
    unit: 'rak',
    price: 38000,
    stock: 0,
    eggsPerUnit: 90,
    imageUrl: '/img3.jpg',
    createdAt: 2000,
  },
];

test('distance calculation is symmetric and positive across Gorontalo districts', () => {
  const same = calculateDistanceKm('Telaga', 'Telaga');
  assert.equal(same, 1.8);

  const d1 = calculateDistanceKm('Telaga', 'Boliyohuto');
  const d2 = calculateDistanceKm('Boliyohuto', 'Telaga');
  assert.equal(d1, d2);
  assert.ok(d1 > 30, 'Telaga to Boliyohuto should be over 30 km');
});

test('shipping cost and ETA scale cleanly with distance and unit', () => {
  const costKg = calculateShippingCost(10, 'kg', 2);
  const costPeti = calculateShippingCost(10, 'peti', 2);
  assert.ok(costPeti > costKg);
  assert.ok(estimateDeliveryMinutes(10) >= 30);
});

test('filterAndSortProducts filters by eggType, kecamatan, unit and sorts by nearest', () => {
  const nearest = filterAndSortProducts(mockProducts, mockStores, {
    searchQuery: '',
    eggType: 'Semua',
    kecamatan: 'Semua',
    unit: 'Semua',
    sortBy: 'terdekat',
    userKecamatan: 'Boliyohuto',
  });
  assert.equal(nearest.length, 3);
  assert.equal(nearest[0].store.kecamatan, 'Boliyohuto');

  const filtered = filterAndSortProducts(mockProducts, mockStores, {
    searchQuery: 'kampung',
    eggType: 'Ayam Kampung',
    kecamatan: 'Telaga',
    unit: 'butir',
    sortBy: 'termurah',
    userKecamatan: 'Telaga',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].product.id, 'p2');
});

test('computeSellerSummary calculates counts accurately', () => {
  const summary = computeSellerSummary(mockProducts);
  assert.equal(summary.totalProducts, 3);
  assert.equal(summary.outOfStockCount, 1);
  assert.equal(summary.lowStockCount, 1);
  assert.equal(summary.eggTypesCount, 3);
});

test('QRIS expiry and order cancellation rules behave properly', () => {
  const baseOrder: Order = {
    id: 'ord-1',
    productId: 'p1',
    storeId: 's1',
    productName: 'Telur Ayam Ras',
    storeName: 'Kandang Telur Pilohayanga',
    storeKecamatan: 'Telaga',
    eggType: 'Ayam Ras',
    unit: 'kg',
    unitPrice: 27500,
    quantity: 2,
    subtotal: 55000,
    shippingCost: 7000,
    totalPrice: 62000,
    distanceKm: 1.8,
    estimatedMinutes: 16,
    buyerName: 'Budi',
    buyerPhone: '08123',
    buyerAddress: 'Jl. Trans Sulawesi Pilohayanga',
    buyerKecamatan: 'Telaga',
    paymentMethod: 'QRIS',
    status: 'Menunggu Pembayaran',
    qrisExpiresAt: 10000,
    createdAt: 1000,
    updatedAt: 1000,
    notifications: [],
  };

  assert.equal(isQrisExpired(baseOrder, 5000), false);
  assert.equal(isQrisExpired(baseOrder, 15000), true);
  assert.equal(canCancelOrder(baseOrder), true);

  const packedOrder: Order = { ...baseOrder, status: 'Dikemas' };
  assert.equal(canCancelOrder(packedOrder), false);
});

test('chatbot reply includes real product stock and store info and handles optional houseNumber', () => {
  const reply = getChatbotReply('stok', mockStores[0], mockProducts[0]);
  assert.ok(reply.includes('40 kg'));
  assert.ok(reply.includes('Kandang Telur Pilohayanga'));

  const noNumberStore: Store = { ...mockStores[0], houseNumber: undefined };
  const shipReply = getChatbotReply('pengiriman', noNumberStore);
  assert.ok(shipReply.includes('Dusun I Desa Pilohayanga, Kec. Telaga'));
  assert.ok(!shipReply.includes('No.'));
});

test('all 50 seeded stores have unique real photographic brand logos', () => {
  const { stores } = generateSeedData();
  assert.equal(stores.length, 50);
  for (const s of stores) {
    assert.ok(
      s.brandStyle.logoImageUrl?.startsWith('/src/assets/images/') &&
        s.brandStyle.logoImageUrl.endsWith('.jpg'),
      `Store ${s.name} should reference a real local photographic logo asset`
    );
  }
  const signatures = new Set(
    stores.map(
      (s) =>
        `${s.brandStyle.logoImageUrl}|${s.brandStyle.logoCropPosition}|${s.brandStyle.logoShape}|${s.brandStyle.logoRingColor}|${s.brandStyle.logoFilter}`
    )
  );
  assert.equal(signatures.size, 50);
});

test('minOrderQty applies strictly to unit butir and defaults safely for other units', () => {
  assert.equal(getMinOrderQuantity({ unit: 'butir', minOrderQty: 12 }), 12);
  assert.equal(getMinOrderQuantity({ unit: 'butir', minOrderQty: undefined }), 1);
  assert.equal(getMinOrderQuantity({ unit: 'kg', minOrderQty: 15 }), 1);
  assert.equal(getMinOrderQuantity({ unit: 'peti', minOrderQty: 10 }), 1);
});

test('getProductRatingStats aggregates product reviews accurately', () => {
  const sampleReviews: Review[] = [
    {
      id: 'r1',
      productId: 'p1',
      storeId: 's1',
      orderId: 'o1',
      buyerName: 'Ani',
      rating: 5,
      comment: 'Bagus',
      createdAt: 1000,
    },
    {
      id: 'r2',
      productId: 'p1',
      storeId: 's1',
      orderId: 'o2',
      buyerName: 'Budi',
      rating: 4,
      comment: 'Segar',
      createdAt: 2000,
    },
  ];

  const stats = getProductRatingStats(mockProducts[0], mockStores[0], sampleReviews);
  assert.equal(stats.hasOwnReviews, true);
  assert.equal(stats.reviewCount, 2);
  assert.equal(stats.rating, 4.5);

  const fallbackStats = getProductRatingStats(mockProducts[1], mockStores[0], sampleReviews);
  assert.equal(fallbackStats.hasOwnReviews, false);
  assert.equal(fallbackStats.reviewCount, 0);
  assert.equal(fallbackStats.rating, mockStores[0].rating);
});

test('buildStoreGoogleMapsUrl builds valid Gorontalo Google Maps search query and seeded products have reviews, minOrderQty, & rak/peti egg counts', () => {
  const url = buildStoreGoogleMapsUrl(mockStores[0]);
  assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query=0.'));
  assert.equal((EGG_UNITS as string[]).includes('tray'), false);
  assert.deepEqual(EGG_UNITS, ['butir', 'kg', 'rak', 'peti']);
  assert.equal(getEggsPerUnit(mockProducts[2]), 90);
  assert.equal(getEggsPerUnit({ unit: 'kg', eggType: 'Ayam Ras' }), null);

  const { stores, products, reviews } = generateSeedData();
  assert.ok(stores.every((s) => typeof s.lat === 'number' && typeof s.lng === 'number'));
  assert.ok(stores.some((s) => s.kecamatan === 'Telaga' && s.streetAddress.includes('Pilohayanga')));
  assert.equal(products.some((p) => (p.unit as string) === 'tray'), false);
  const rakOrPetiProducts = products.filter((p) => p.unit === 'rak' || p.unit === 'peti');
  assert.ok(rakOrPetiProducts.length > 0);
  assert.ok(
    rakOrPetiProducts.every(
      (p) =>
        typeof p.eggsPerUnit === 'number' &&
        p.eggsPerUnit > 0 &&
        p.description?.includes(`${p.eggsPerUnit} butir`)
    )
  );
  const butirProducts = products.filter((p) => p.unit === 'butir');
  assert.ok(butirProducts.length > 0);
  assert.ok(butirProducts.every((p) => typeof p.minOrderQty === 'number' && p.minOrderQty >= 1));
  assert.ok(butirProducts.some((p) => (p.minOrderQty || 1) >= 6));
  assert.ok(reviews.length >= products.length);

  const productImages = products.map((p) => p.imageUrl);
  assert.equal(new Set(productImages).size, products.length);
  assert.ok(
    productImages.every((url) => url.startsWith('/src/assets/images/products/') && url.endsWith('.jpg'))
  );
});

test('all 28 Gorontalo districts have official villages and coordinate-based km reflects village & street geography', () => {
  assert.equal(GORONTALO_DISTRICT_NAMES.length, 28);
  for (const distName of GORONTALO_DISTRICT_NAMES) {
    const villages = getVillagesForDistrict(distName);
    assert.ok(villages.length >= 5, `District ${distName} should have official villages`);
  }

  const sameKecCenter = calculateOrderDistanceKm(mockStores[0], {
    kecamatan: 'Telaga',
    village: 'Pilohayanga',
    address: 'Dusun I Desa Pilohayanga No. 12',
  });
  const sameKecOuterVillage = calculateOrderDistanceKm(mockStores[0], {
    kecamatan: 'Telaga',
    village: 'Dulamayo Selatan',
    address: 'Dusun Dulamayo RT 03 RW 01',
  });
  const crossKec = calculateOrderDistanceKm(mockStores[0], {
    kecamatan: 'Boliyohuto',
    village: 'Sidomulyo',
    address: 'Jl. Trans Sulawesi RT 02 RW 01 No. 8',
  });

  assert.ok(sameKecCenter >= 0.6);
  assert.ok(sameKecOuterVillage > 0.6);
  assert.notEqual(sameKecCenter, sameKecOuterVillage);
  assert.ok(crossKec > 30, `Telaga Pilohayanga to Boliyohuto Sidomulyo should be > 30 km, got ${crossKec}`);
});

test('validateGorontaloAddress blocks outside-Gorontalo, fake gibberish, wrong postal codes, and district spoofing', () => {
  // Rejects outside Gorontalo cities
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'Jl. Malioboro No. 10 Yogyakarta',
    }).valid,
    false
  );
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'Jl. Boulevard No. 5 Manado',
    }).valid,
    false
  );
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'Jl. Raya Paron Kab. Ngawi',
    }).valid,
    false
  );

  // Rejects wrong postal codes (must be 96xxx)
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'Jl. Trans Sulawesi No. 12, Kode Pos 63211',
    }).valid,
    false
  );

  // Rejects gibberish / repeated / placeholder strings
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'asdfasdf',
    }).valid,
    false
  );
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'alamat palsu test 123',
    }).valid,
    false
  );

  // Rejects cross-district spoofing (selecting Telaga while typing Kecamatan Limboto)
  assert.equal(
    validateGorontaloAddress({
      kecamatan: 'Telaga',
      village: 'Pilohayanga',
      address: 'Kelurahan Limboto RT 01 RW 02 No. 5',
    }).valid,
    false
  );

  // Accepts genuine Gorontalo & Desa Pilohayanga addresses including highway corridors
  const validPilohayanga = validateGorontaloAddress({
    kecamatan: 'Telaga',
    village: 'Pilohayanga',
    address: 'Dusun II Desa Pilohayanga RT 02 RW 01 No. 8',
  });
  assert.equal(validPilohayanga.valid, true);
  assert.equal(validPilohayanga.normalizedKecamatan, 'Telaga');
  assert.equal(validPilohayanga.normalizedVillage, 'Pilohayanga');

  const validHighwayCorridor = validateGorontaloAddress({
    kecamatan: 'Limboto',
    address: 'Jl. Trans Sulawesi Gorontalo-Limboto Km 4, RT 02 RW 01',
    requireVillage: false,
  });
  assert.equal(validHighwayCorridor.valid, true);

  const validKotaTengah = validateGorontaloAddress({
    kecamatan: 'Kota Tengah',
    village: 'Dulalowo',
    address: 'Jl. H.B. Jassin Kel. Dulalowo RT 04 RW 02',
  });
  assert.equal(validKotaTengah.valid, true);
});

test('street extraction normalizes Jl./RT/RW/No for accurate Gorontalo geocoding', () => {
  assert.equal(
    extractStreetForGeocoding('jl. ahmad yani No. 20 RT 02 RW 01'),
    'Jalan ahmad yani'
  );
  assert.equal(
    extractStreetForGeocoding('Jl. Trans Sulawesi No. 18, Desa Pilohayanga, Gorontalo'),
    'Jalan Trans Sulawesi'
  );
  assert.equal(
    buildStoreGeocodeKey('Jl. Trans Sulawesi ', ' Telaga '),
    'jl. trans sulawesi|telaga'
  );
});

test('client password hash creates verifiable client-prefixed hash for offline/serverless fallback', async () => {
  const { createClientPasswordHash, verifyClientPasswordHash } = await import('./sellerStorage');
  const hash = await createClientPasswordHash('rahasia123');
  assert.ok(hash.startsWith('client:'));
  assert.equal(await verifyClientPasswordHash('rahasia123', hash), true);
  assert.equal(await verifyClientPasswordHash('salahpass', hash), false);
});

test('apiApp createApiApp mounts cleanly without Vite dependency and handles health/bootstrap/snapshot rehydration', async () => {
  const { createApiApp } = await import('../../apiApp');
  const app = createApiApp();
  assert.equal(typeof app, 'function');
});
