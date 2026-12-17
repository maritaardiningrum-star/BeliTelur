import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceKm,
  calculateOrderDistanceKm,
  calculateShippingCost,
  canCancelOrder,
  computeSellerSummary,
  estimateDeliveryMinutes,
  filterAndSortProducts,
  getChatbotReply,
  getMinOrderQuantity,
  getProductRatingStats,
  isQrisExpired,
} from './marketplace';
import {
  NGAWI_DISTRICT_NAMES,
  buildStoreGoogleMapsUrl,
  extractStreetForGeocoding,
  getVillagesForDistrict,
  validateNgawiAddress,
} from './ngawi';
import { buildStoreGeocodeKey } from './ngawiGeocoder';
import { generateSeedData } from '../data/seedNgawi';
import type { Order, Product, Review, Store } from '../types';

const mockStores: Store[] = [
  {
    id: 's1',
    sellerId: 'u1',
    name: 'Sumber Telur Ngawi',
    phone: '081234567890',
    streetAddress: 'Jl. Ahmad Yani',
    houseNumber: '12',
    kecamatan: 'Ngawi',
    paymentSupport: 'Keduanya',
    brandStyle: {
      monogram: 'ST',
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
    name: 'Puyuh Berkah Mantingan',
    phone: '081234567891',
    streetAddress: 'Jl. Raya Mantingan',
    houseNumber: '88',
    kecamatan: 'Mantingan',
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
    name: 'Telur Puyuh Segar 1 Tray',
    eggType: 'Telur Puyuh',
    unit: 'tray',
    price: 38000,
    stock: 0,
    imageUrl: '/img3.jpg',
    createdAt: 2000,
  },
];

test('distance calculation is symmetric and positive across Ngawi districts', () => {
  const same = calculateDistanceKm('Ngawi', 'Ngawi');
  assert.equal(same, 1.8);

  const d1 = calculateDistanceKm('Ngawi', 'Mantingan');
  const d2 = calculateDistanceKm('Mantingan', 'Ngawi');
  assert.equal(d1, d2);
  assert.ok(d1 > 20, 'Ngawi to Mantingan should be over 20 km');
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
    userKecamatan: 'Mantingan',
  });
  assert.equal(nearest.length, 3);
  assert.equal(nearest[0].store.kecamatan, 'Mantingan');

  const filtered = filterAndSortProducts(mockProducts, mockStores, {
    searchQuery: 'kampung',
    eggType: 'Ayam Kampung',
    kecamatan: 'Ngawi',
    unit: 'butir',
    sortBy: 'termurah',
    userKecamatan: 'Ngawi',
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
    storeName: 'Sumber Telur',
    storeKecamatan: 'Ngawi',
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
    buyerAddress: 'Jl. Merdeka',
    buyerKecamatan: 'Ngawi',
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
  assert.ok(reply.includes('Sumber Telur Ngawi'));

  const noNumberStore: Store = { ...mockStores[0], houseNumber: undefined };
  const shipReply = getChatbotReply('pengiriman', noNumberStore);
  assert.ok(shipReply.includes('Jl. Ahmad Yani, Kec. Ngawi'));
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

test('buildStoreGoogleMapsUrl builds valid Ngawi Google Maps search query and seeded products have reviews & minOrderQty', () => {
  const url = buildStoreGoogleMapsUrl(mockStores[0]);
  assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query=-7.'));

  const { stores, products, reviews } = generateSeedData();
  assert.ok(stores.every((s) => typeof s.lat === 'number' && typeof s.lng === 'number'));
  const butirProducts = products.filter((p) => p.unit === 'butir');
  assert.ok(butirProducts.length > 0);
  assert.ok(butirProducts.every((p) => typeof p.minOrderQty === 'number' && p.minOrderQty >= 1));
  assert.ok(butirProducts.some((p) => (p.minOrderQty || 1) >= 6));
  assert.ok(reviews.length >= products.length);
});

test('all 19 Ngawi districts have official villages and coordinate-based km reflects village & street geography', () => {
  assert.equal(NGAWI_DISTRICT_NAMES.length, 19);
  for (const distName of NGAWI_DISTRICT_NAMES) {
    const villages = getVillagesForDistrict(distName);
    assert.ok(villages.length >= 5, `District ${distName} should have official villages`);
  }

  const sameKecCenter = calculateOrderDistanceKm(mockStores[0], {
    kecamatan: 'Ngawi',
    village: 'Karangtengah',
    address: 'Jl. Ahmad Yani No. 12',
  });
  const sameKecOuterVillage = calculateOrderDistanceKm(mockStores[0], {
    kecamatan: 'Ngawi',
    village: 'Watualang',
    address: 'Dusun Watualang RT 03 RW 01',
  });
  const crossKec = calculateOrderDistanceKm(mockStores[0], {
    kecamatan: 'Mantingan',
    village: 'Sambirejo',
    address: 'Dusun Krajan RT 02 RW 01 No. 8',
  });

  assert.ok(sameKecCenter >= 0.6);
  assert.ok(sameKecOuterVillage > 0.6);
  assert.notEqual(sameKecCenter, sameKecOuterVillage);
  assert.ok(crossKec > 25, `Ngawi to Mantingan Sambirejo should be > 25 km, got ${crossKec}`);
});

test('validateNgawiAddress blocks outside-Ngawi, fake gibberish, wrong postal codes, and district spoofing', () => {
  // Rejects outside Ngawi cities
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Ngawi',
      village: 'Karangtengah',
      address: 'Jl. Malioboro No. 10 Yogyakarta',
    }).valid,
    false
  );
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Ngawi',
      village: 'Karangtengah',
      address: 'Jl. Tunjungan No. 5 Surabaya',
    }).valid,
    false
  );
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Paron',
      village: 'Paron',
      address: 'Jl. Raya Maospati Kab. Magetan',
    }).valid,
    false
  );

  // Rejects wrong postal codes (must be 632xx)
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Ngawi',
      village: 'Karangtengah',
      address: 'Jl. Merdeka No. 12, Kode Pos 63111',
    }).valid,
    false
  );

  // Rejects gibberish / repeated / placeholder strings
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Ngawi',
      village: 'Karangtengah',
      address: 'asdfasdf',
    }).valid,
    false
  );
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Ngawi',
      village: 'Karangtengah',
      address: 'alamat palsu test 123',
    }).valid,
    false
  );

  // Rejects cross-district spoofing (selecting Ngawi while typing Desa Mantingan)
  assert.equal(
    validateNgawiAddress({
      kecamatan: 'Ngawi',
      village: 'Karangtengah',
      address: 'Desa Mantingan RT 01 RW 02 No. 5',
    }).valid,
    false
  );

  // Accepts genuine Ngawi addresses including highway corridors & shared village names
  const validMantingan = validateNgawiAddress({
    kecamatan: 'Mantingan',
    village: 'Sambirejo',
    address: 'Dusun Krajan RT 02 RW 01 No. 8',
  });
  assert.equal(validMantingan.valid, true);
  assert.equal(validMantingan.normalizedKecamatan, 'Mantingan');
  assert.equal(validMantingan.normalizedVillage, 'Sambirejo');

  const validHighwayCorridor = validateNgawiAddress({
    kecamatan: 'Kedunggalar',
    address: 'Jl. Raya Ngawi-Solo Km 4, RT 02 RW 01',
    requireVillage: false,
  });
  assert.equal(validHighwayCorridor.valid, true);

  const validGenengKasreman = validateNgawiAddress({
    kecamatan: 'Geneng',
    village: 'Kasreman',
    address: 'Desa Kasreman RT 04 RW 02',
  });
  assert.equal(validGenengKasreman.valid, true);
});

test('street extraction normalizes Jl./RT/RW/No for accurate Ngawi geocoding', () => {
  assert.equal(
    extractStreetForGeocoding('jl. yos sudarso No. 20 RT 02 RW 01'),
    'Jalan yos sudarso'
  );
  assert.equal(
    extractStreetForGeocoding('Jl. Sukowati No. 18, Kel. Karangtengah, Ngawi'),
    'Jalan Sukowati'
  );
  assert.equal(
    buildStoreGeocodeKey('Jl. Yos Sudarso ', ' Ngawi '),
    'jl. yos sudarso|ngawi'
  );
});



