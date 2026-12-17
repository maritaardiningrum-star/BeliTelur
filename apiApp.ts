import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  buildMerchantQrisSvgDataUrl,
  buildRealPhotoLogoStyle,
  EGG_PHOTO_MAP,
  generateSeedData,
} from './src/data/seedGorontalo';
import type {
  ChatMessage,
  EggType,
  Order,
  OrderStatus,
  Product,
  Review,
  SellerProfile,
  Store,
} from './src/types';
import {
  calculateShippingCost,
  canCancelOrder,
  getChatbotReply,
  getMinOrderQuantity,
  isQrisExpired,
} from './src/utils/marketplace';
import {
  findExactDistrict,
  getStoreCoordinates,
  validateGorontaloAddress,
} from './src/utils/gorontalo';
import {
  buildStoreGeocodeKey,
  calculateAccurateRouteKm,
  resolveRealBuyerCoordinates,
  resolveRealStoreCoordinates,
} from './src/utils/gorontaloGeocoder';

interface StoredSeller extends SellerProfile {
  passwordHash: string;
}

interface DatabaseSchema {
  sellers: StoredSeller[];
  stores: Store[];
  products: Product[];
  orders: Order[];
  reviews: Review[];
  chats: ChatMessage[];
  sessions?: Record<string, string>;
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const BUNDLED_DATA_DIR = path.resolve(process.cwd(), 'data');
const BUNDLED_DB_FILE = path.join(BUNDLED_DATA_DIR, 'belitelur-db.json');
const DATA_DIR = IS_VERCEL ? '/tmp/belitelur-data' : BUNDLED_DATA_DIR;
const DB_FILE = path.join(DATA_DIR, 'belitelur-db.json');

const sessions = new Map<string, string>(); // token -> sellerId

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false;
  if (stored.startsWith('client:')) {
    const [, salt, hex] = stored.split(':');
    if (!salt || !hex) return false;
    const computed = crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
    if (computed.length !== hex.length) return false;
    return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(hex, 'hex'));
  }
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(key, 'hex'));
}

function loadOrCreateDatabase(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Ignore read-only fs errors
  }

  const candidateFile = fs.existsSync(DB_FILE)
    ? DB_FILE
    : fs.existsSync(BUNDLED_DB_FILE)
    ? BUNDLED_DB_FILE
    : null;

  if (candidateFile) {
    try {
      const raw = fs.readFileSync(candidateFile, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed.stores?.length >= 50 && parsed.products?.length > 0) {
        let upgraded = false;
        const hasLegacyNonGorontaloSeed = parsed.stores.some(
          (st) => st.sellerId?.startsWith('seller-seed-') && !findExactDistrict(st.kecamatan)
        );
        const hasSeedTrayOrMissingPackInfo = parsed.products.some(
          (p) =>
            p.id?.startsWith('prod-') &&
            p.id.length <= 10 &&
            ((p.unit as string) === 'tray' ||
              ((p.unit === 'rak' || p.unit === 'peti') && typeof p.eggsPerUnit !== 'number'))
        );

        if (hasLegacyNonGorontaloSeed || hasSeedTrayOrMissingPackInfo) {
          const seed = generateSeedData();
          const customStores = parsed.stores
            .filter((st) => !st.sellerId?.startsWith('seller-seed-'))
            .map((st) => {
              if (!findExactDistrict(st.kecamatan)) {
                const nextKec = 'Telaga';
                const coords = getStoreCoordinates({ id: st.id, name: st.name, kecamatan: nextKec });
                return {
                  ...st,
                  kecamatan: nextKec,
                  lat: coords.lat,
                  lng: coords.lng,
                  geocodedAddressKey: undefined,
                };
              }
              return st;
            });
          const customStoreIds = new Set(customStores.map((st) => st.id));
          const customProducts = parsed.products
            .filter((p) => customStoreIds.has(p.storeId))
            .map((p) =>
              (p.unit as string) === 'tray'
                ? { ...p, unit: 'rak' as const, eggsPerUnit: p.eggsPerUnit || 30 }
                : p
            );
          const customReviews = (parsed.reviews || []).filter((r) => customStoreIds.has(r.storeId));

          parsed.stores = [...customStores, ...seed.stores];
          parsed.products = [...customProducts, ...seed.products];
          parsed.reviews = [...customReviews, ...seed.reviews];
          upgraded = true;
        } else {
          const seedProducts = generateSeedData().products;
          const seedImgById = new Map(seedProducts.map((sp) => [sp.id, sp.imageUrl]));
          parsed.products.forEach((p) => {
            const targetUrl = seedImgById.get(p.id);
            if (targetUrl && p.imageUrl !== targetUrl) {
              p.imageUrl = targetUrl;
              upgraded = true;
            }
          });
        }

        parsed.stores.forEach((store, idx) => {
          if (!findExactDistrict(store.kecamatan)) {
            store.kecamatan = 'Telaga';
            const coords = getStoreCoordinates({ id: store.id, name: store.name, kecamatan: 'Telaga' });
            store.lat = coords.lat;
            store.lng = coords.lng;
            store.geocodedAddressKey = undefined;
            upgraded = true;
          }
          if (!store.brandStyle?.logoImageUrl) {
            store.brandStyle = buildRealPhotoLogoStyle(store.name, idx);
            upgraded = true;
          }
          if (typeof store.lat !== 'number' || typeof store.lng !== 'number') {
            const coords = getStoreCoordinates(store);
            store.lat = coords.lat;
            store.lng = coords.lng;
            upgraded = true;
          }
        });
        if (!parsed.sessions) {
          parsed.sessions = {};
          upgraded = true;
        }
        Object.entries(parsed.sessions).forEach(([tok, sid]) => {
          sessions.set(tok, sid);
        });
        if (upgraded) {
          try {
            fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
          } catch {
            // Safe fallback if filesystem is read-only
          }
        }
        return parsed;
      }
    } catch {
      // Recreate from seed if corrupted
    }
  }

  const seed = generateSeedData();
  const initialDb: DatabaseSchema = {
    sellers: [],
    stores: seed.stores,
    products: seed.products,
    orders: [],
    reviews: seed.reviews,
    chats: [],
    sessions: {},
  };
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  } catch {
    // Safe fallback if filesystem is read-only
  }
  return initialDb;
}

const db: DatabaseSchema = loadOrCreateDatabase();

function saveDb() {
  db.sessions = Object.fromEntries(sessions.entries());
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Safe fallback if filesystem is read-only
  }
}

function upsertStoreSnapshot(snapshot: unknown): Store | undefined {
  if (!snapshot || typeof snapshot !== 'object') return undefined;
  const st = snapshot as Store;
  if (!st.id || !st.name) return undefined;
  const existing = db.stores.find((s) => s.id === st.id);
  if (existing) return existing;
  const normalized = { ...st };
  if (!findExactDistrict(normalized.kecamatan)) {
    normalized.kecamatan = 'Telaga';
    const coords = getStoreCoordinates({ id: normalized.id, name: normalized.name, kecamatan: 'Telaga' });
    normalized.lat = coords.lat;
    normalized.lng = coords.lng;
  }
  db.stores.unshift(normalized);
  saveDb();
  return normalized;
}

function upsertProductSnapshot(snapshot: unknown): Product | undefined {
  if (!snapshot || typeof snapshot !== 'object') return undefined;
  const p = snapshot as Product;
  if (!p.id || !p.storeId || !p.name) return undefined;
  const existing = db.products.find((item) => item.id === p.id);
  if (existing) return existing;
  db.products.unshift({ ...p });
  saveDb();
  return p;
}

function upsertOrderSnapshot(snapshot: unknown): Order | undefined {
  if (!snapshot || typeof snapshot !== 'object') return undefined;
  const ord = snapshot as Order;
  if (!ord.id || !ord.productId || !ord.storeId) return undefined;
  const existing = db.orders.find((o) => o.id === ord.id);
  if (existing) return existing;
  db.orders.unshift({ ...ord, notifications: Array.isArray(ord.notifications) ? [...ord.notifications] : [] });
  saveDb();
  return db.orders[0];
}

function reconcileExpiredQrisOrders(): boolean {
  const now = Date.now();
  let changed = false;
  for (const order of db.orders) {
    if (isQrisExpired(order, now)) {
      order.status = 'Dibatalkan';
      order.updatedAt = now;
      order.notifications.push({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        status: 'Dibatalkan',
        message: 'Batas waktu pembayaran QRIS 24 jam telah habis. Pesanan otomatis dibatalkan.',
      });
      const product = db.products.find((p) => p.id === order.productId);
      if (product) {
        product.stock += order.quantity;
      }
      changed = true;
    }
  }
  if (changed) saveDb();
  return changed;
}

const QRIS_AUTO_SETTLE_MS = 4000;

function settleQrisIfPaid(order: Order): boolean {
  if (order.paymentMethod !== 'QRIS' || order.status !== 'Menunggu Pembayaran') {
    return false;
  }
  const now = Date.now();
  if (isQrisExpired(order, now)) {
    return false;
  }
  if (now - order.createdAt >= QRIS_AUTO_SETTLE_MS) {
    order.status = 'Menunggu Konfirmasi';
    order.updatedAt = now;
    order.notifications.push({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      status: 'Menunggu Konfirmasi',
      message: `Pembayaran QRIS masuk otomatis! Pesanan diteruskan ke ${order.storeName}.`,
    });
    saveDb();
    return true;
  }
  return false;
}

function getAuthSeller(req: express.Request): StoredSeller | null {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  let sellerId = sessions.get(token);

  // Rehydrate seller/store from optional request authSync on stateless serverless cold starts
  const authSync = req.body?.authSync;
  if (
    !sellerId &&
    authSync &&
    authSync.token === token &&
    authSync.seller?.id &&
    authSync.seller?.email &&
    authSync.passwordHash
  ) {
    if (!db.sellers.some((s) => s.id === authSync.seller.id)) {
      db.sellers.push({
        ...authSync.seller,
        passwordHash: authSync.passwordHash,
      });
    }
    if (authSync.store) {
      upsertStoreSnapshot(authSync.store);
    }
    sessions.set(token, authSync.seller.id);
    sellerId = authSync.seller.id;
    saveDb();
  }

  if (!sellerId) return null;
  return db.sellers.find((s) => s.id === sellerId) || null;
}

async function ensureStoreAccurateCoords(store: Store): Promise<{ lat: number; lng: number }> {
  const expectedKey = buildStoreGeocodeKey(store.streetAddress, store.kecamatan);
  if (
    store.geocodedAddressKey === expectedKey &&
    typeof store.lat === 'number' &&
    typeof store.lng === 'number'
  ) {
    return { lat: store.lat, lng: store.lng };
  }
  const resolved = await resolveRealStoreCoordinates(store);
  if (resolved.fromRealGeocode) {
    store.lat = resolved.lat;
    store.lng = resolved.lng;
    store.geocodedAddressKey = resolved.geocodedAddressKey;
    saveDb();
  }
  return { lat: resolved.lat, lng: resolved.lng };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, stores: db.stores.length, products: db.products.length });
  });

  app.get('/api/bootstrap', (_req, res) => {
    reconcileExpiredQrisOrders();
    res.json({
      stores: db.stores,
      products: db.products,
      reviews: db.reviews,
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      storeName,
      phone,
      altPhone,
      streetAddress,
      houseNumber,
      kecamatan,
      description,
      paymentSupport,
      qrisImage,
    } = req.body || {};

    if (!fullName?.trim() || !email?.trim() || !password || !storeName?.trim() || !phone?.trim() || !streetAddress?.trim() || !kecamatan?.trim()) {
      res.status(400).json({ error: 'Mohon lengkapi semua kolom wajib akun dan toko.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password dan ulangi password tidak sama.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (db.sellers.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk menggunakan email tersebut.' });
      return;
    }
    if ((paymentSupport === 'QRIS' || paymentSupport === 'Keduanya') && !qrisImage) {
      res.status(400).json({ error: 'Mohon unggah foto QRIS toko Anda karena memilih metode QRIS.' });
      return;
    }

    const storeAddrCheck = validateGorontaloAddress({
      kecamatan: kecamatan.trim(),
      address: `${streetAddress.trim()}${houseNumber?.trim() ? ` No. ${houseNumber.trim()}` : ''}`,
      requireVillage: false,
    });
    if (!storeAddrCheck.valid) {
      res.status(400).json({ error: storeAddrCheck.reason });
      return;
    }

    const sellerId = `seller-${crypto.randomUUID().slice(0, 8)}`;
    const storeId = `store-${crypto.randomUUID().slice(0, 8)}`;
    const now = Date.now();
    const storeIndex = db.stores.length;
    const coords = await resolveRealStoreCoordinates({
      id: storeId,
      name: storeName.trim(),
      streetAddress: streetAddress.trim(),
      houseNumber: houseNumber?.trim() || undefined,
      kecamatan: storeAddrCheck.normalizedKecamatan,
    });

    const newStore: Store = {
      id: storeId,
      sellerId,
      name: storeName.trim(),
      phone: phone.trim(),
      altPhone: altPhone?.trim() || undefined,
      streetAddress: streetAddress.trim(),
      houseNumber: houseNumber?.trim() || undefined,
      kecamatan: storeAddrCheck.normalizedKecamatan,
      description: description?.trim() || undefined,
      paymentSupport: paymentSupport || 'COD',
      qrisImage: qrisImage || (paymentSupport !== 'COD' ? buildMerchantQrisSvgDataUrl(storeName.trim(), 'ID1026099999') : undefined),
      brandStyle: buildRealPhotoLogoStyle(storeName.trim(), storeIndex),
      lat: coords.lat,
      lng: coords.lng,
      geocodedAddressKey: coords.geocodedAddressKey || undefined,
      rating: 5.0,
      reviewCount: 0,
      createdAt: now,
    };

    const newSeller: StoredSeller = {
      id: sellerId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      storeId,
    };

    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, sellerId);
    db.stores.unshift(newStore);
    db.sellers.push(newSeller);
    saveDb();

    res.status(201).json({
      token,
      seller: {
        id: newSeller.id,
        fullName: newSeller.fullName,
        email: newSeller.email,
        storeId: newSeller.storeId,
      },
      store: newStore,
      passwordHash: newSeller.passwordHash,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password, localAccounts } = req.body || {};
    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'Email dan password wajib diisi.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    let seller = db.sellers.find((s) => s.email.toLowerCase() === normalizedEmail);

    // Restore registered account from client local backup if server storage was reset
    if (!seller && Array.isArray(localAccounts)) {
      const backup = localAccounts.find(
        (a: any) => a?.seller?.email?.toLowerCase() === normalizedEmail && a?.passwordHash
      );
      if (backup && verifyPassword(password, backup.passwordHash)) {
        seller = {
          ...backup.seller,
          passwordHash: backup.passwordHash,
        };
        if (seller) {
          db.sellers.push(seller);
          if (backup.store && !db.stores.some((st) => st.id === backup.store.id)) {
            db.stores.unshift(backup.store);
          }
          if (Array.isArray(backup.products)) {
            for (const prod of backup.products) {
              if (prod?.id && !db.products.some((p) => p.id === prod.id)) {
                db.products.unshift(prod);
              }
            }
          }
          saveDb();
        }
      }
    }

    if (!seller || !verifyPassword(password, seller.passwordHash)) {
      res.status(401).json({ error: 'Email atau password tidak sesuai.' });
      return;
    }
    const store = db.stores.find((st) => st.id === seller.storeId);
    if (!store) {
      res.status(404).json({ error: 'Profil toko tidak ditemukan.' });
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, seller.id);
    saveDb();

    res.json({
      token,
      seller: {
        id: seller.id,
        fullName: seller.fullName,
        email: seller.email,
        storeId: seller.storeId,
      },
      store,
      passwordHash: seller.passwordHash,
    });
  });

  app.post('/api/auth/sync-local', (req, res) => {
    const { accounts, customProducts, activeToken } = req.body || {};
    let changed = false;

    if (Array.isArray(accounts)) {
      for (const entry of accounts) {
        if (entry?.seller?.id && entry?.seller?.email && entry?.passwordHash) {
          if (!db.sellers.some((s) => s.id === entry.seller.id || s.email.toLowerCase() === entry.seller.email.toLowerCase())) {
            db.sellers.push({
              ...entry.seller,
              passwordHash: entry.passwordHash,
            });
            changed = true;
          }
        }
        if (entry?.store?.id && !db.stores.some((st) => st.id === entry.store.id)) {
          const syncedStore = { ...entry.store };
          if (!findExactDistrict(syncedStore.kecamatan)) {
            syncedStore.kecamatan = 'Telaga';
            const coords = getStoreCoordinates({ id: syncedStore.id, name: syncedStore.name, kecamatan: 'Telaga' });
            syncedStore.lat = coords.lat;
            syncedStore.lng = coords.lng;
            syncedStore.geocodedAddressKey = undefined;
          }
          db.stores.unshift(syncedStore);
          changed = true;
        }
        if (entry?.token && entry?.seller?.id && !sessions.has(entry.token)) {
          sessions.set(entry.token, entry.seller.id);
          changed = true;
        }
      }
    }

    if (Array.isArray(customProducts)) {
      for (const prod of customProducts) {
        if (prod?.id && !db.products.some((p) => p.id === prod.id)) {
          db.products.unshift(prod);
          changed = true;
        }
      }
    }

    if (activeToken && sessions.has(activeToken)) {
      const sid = sessions.get(activeToken)!;
      const seller = db.sellers.find((s) => s.id === sid);
      const store = seller ? db.stores.find((st) => st.id === seller.storeId) : undefined;
      if (changed) saveDb();
      res.json({
        stores: db.stores,
        products: db.products,
        reviews: db.reviews,
        seller: seller
          ? { id: seller.id, fullName: seller.fullName, email: seller.email, storeId: seller.storeId }
          : null,
        store: store || null,
      });
      return;
    }

    if (changed) saveDb();
    res.json({
      stores: db.stores,
      products: db.products,
      reviews: db.reviews,
      seller: null,
      store: null,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (token) {
      sessions.delete(token);
      saveDb();
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Sesi berakhir.' });
      return;
    }
    const store = db.stores.find((st) => st.id === seller.storeId);
    res.json({
      seller: {
        id: seller.id,
        fullName: seller.fullName,
        email: seller.email,
        storeId: seller.storeId,
      },
      store,
    });
  });

  app.put('/api/seller/store', async (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const store = db.stores.find((st) => st.id === seller.storeId);
    if (!store) {
      res.status(404).json({ error: 'Toko tidak ditemukan.' });
      return;
    }
    const {
      name,
      phone,
      altPhone,
      streetAddress,
      houseNumber,
      kecamatan,
      deliveryAreas,
      description,
      paymentSupport,
      qrisImage,
    } = req.body || {};

    if (!name?.trim() || !phone?.trim() || !streetAddress?.trim() || !kecamatan?.trim()) {
      res.status(400).json({ error: 'Nama toko, telepon, dan alamat wajib diisi.' });
      return;
    }
    if ((paymentSupport === 'QRIS' || paymentSupport === 'Keduanya') && !qrisImage && !store.qrisImage) {
      res.status(400).json({ error: 'Mohon unggah foto QRIS toko Anda.' });
      return;
    }

    const storeAddrCheck = validateGorontaloAddress({
      kecamatan: kecamatan.trim(),
      address: `${streetAddress.trim()}${houseNumber?.trim() ? ` No. ${houseNumber.trim()}` : ''}`,
      requireVillage: false,
    });
    if (!storeAddrCheck.valid) {
      res.status(400).json({ error: storeAddrCheck.reason });
      return;
    }

    const coords = await resolveRealStoreCoordinates({
      id: store.id,
      name: name.trim(),
      streetAddress: streetAddress.trim(),
      houseNumber: houseNumber?.trim() || undefined,
      kecamatan: storeAddrCheck.normalizedKecamatan,
    });

    if (Array.isArray(deliveryAreas)) {
      const normalizedAreas = Array.from(
        new Set(
          deliveryAreas
            .map((a) => findExactDistrict(String(a))?.name)
            .filter((v): v is string => Boolean(v))
        )
      );
      store.deliveryAreas = normalizedAreas.length > 0 ? normalizedAreas : undefined;
    }

    store.name = name.trim();
    store.phone = phone.trim();
    store.altPhone = altPhone?.trim() || undefined;
    store.streetAddress = streetAddress.trim();
    store.houseNumber = houseNumber?.trim() || undefined;
    store.kecamatan = storeAddrCheck.normalizedKecamatan;
    store.lat = coords.lat;
    store.lng = coords.lng;
    store.geocodedAddressKey = coords.geocodedAddressKey || undefined;
    store.description = description?.trim() || undefined;
    store.paymentSupport = paymentSupport || store.paymentSupport;
    if (qrisImage) store.qrisImage = qrisImage;
    saveDb();

    res.json({ store });
  });

  app.post('/api/seller/products', (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const { name, eggType, unit, price, stock, minOrderQty, eggsPerUnit, description, imageUrl } = req.body || {};
    if (!name?.trim() || !eggType || !unit || Number(price) <= 0 || Number(stock) < 0) {
      res.status(400).json({ error: 'Lengkapi nama produk, jenis telur, satuan, harga, dan stok.' });
      return;
    }
    const typedEgg = eggType as EggType;
    const normalizedMinQty =
      unit === 'butir' ? Math.max(1, Math.floor(Number(minOrderQty) || 1)) : undefined;
    const normalizedEggsPerUnit =
      unit === 'rak' || unit === 'peti'
        ? Math.max(1, Math.floor(Number(eggsPerUnit) || (unit === 'rak' ? 30 : 240)))
        : undefined;
    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      storeId: seller.storeId,
      name: name.trim(),
      eggType: typedEgg,
      unit,
      price: Math.round(Number(price)),
      stock: Math.floor(Number(stock)),
      minOrderQty: normalizedMinQty,
      eggsPerUnit: normalizedEggsPerUnit,
      description: description?.trim() || undefined,
      imageUrl: imageUrl || EGG_PHOTO_MAP[typedEgg] || EGG_PHOTO_MAP['Ayam Ras'],
      createdAt: Date.now(),
    };
    db.products.unshift(newProduct);
    saveDb();
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/seller/products/:id', (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    if (req.body?.productSnapshot) {
      upsertProductSnapshot(req.body.productSnapshot);
    }
    const product = db.products.find((p) => p.id === req.params.id && p.storeId === seller.storeId);
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    const { name, eggType, unit, price, stock, minOrderQty, eggsPerUnit, description, imageUrl } = req.body || {};
    if (name !== undefined) product.name = String(name).trim();
    if (eggType !== undefined) product.eggType = eggType;
    if (unit !== undefined) product.unit = unit;
    if (price !== undefined && Number(price) > 0) product.price = Math.round(Number(price));
    if (stock !== undefined && Number(stock) >= 0) product.stock = Math.floor(Number(stock));
    if (product.unit === 'butir') {
      if (minOrderQty !== undefined) {
        product.minOrderQty = Math.max(1, Math.floor(Number(minOrderQty) || 1));
      }
      product.eggsPerUnit = undefined;
    } else if (product.unit === 'rak' || product.unit === 'peti') {
      product.minOrderQty = undefined;
      if (eggsPerUnit !== undefined) {
        product.eggsPerUnit = Math.max(1, Math.floor(Number(eggsPerUnit) || (product.unit === 'rak' ? 30 : 240)));
      }
    } else {
      product.minOrderQty = undefined;
      product.eggsPerUnit = undefined;
    }
    if (description !== undefined) product.description = String(description).trim() || undefined;
    if (imageUrl) product.imageUrl = imageUrl;

    saveDb();
    res.json({ product });
  });

  app.delete('/api/seller/products/:id', (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const idx = db.products.findIndex((p) => p.id === req.params.id && p.storeId === seller.storeId);
    if (idx === -1) {
      res.json({ ok: true });
      return;
    }
    db.products.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/shipping-estimate', async (req, res) => {
    const {
      storeId,
      storeSnapshot,
      buyerKecamatan,
      buyerVillage,
      buyerAddress,
      unit = 'kg',
      quantity = 1,
    } = req.body || {};

    let store = db.stores.find((s) => s.id === storeId);
    if (!store && storeSnapshot) {
      store = upsertStoreSnapshot(storeSnapshot);
    }
    if (!store) {
      res.status(404).json({ valid: false, reason: 'Toko penjual tidak ditemukan.' });
      return;
    }

    const addrCheck = validateGorontaloAddress({
      kecamatan: buyerKecamatan || store.kecamatan,
      village: buyerVillage,
      address: buyerAddress || '',
      requireVillage: true,
    });

    if (!addrCheck.valid) {
      res.json({ valid: false, reason: addrCheck.reason });
      return;
    }
    if (
      store.deliveryAreas &&
      store.deliveryAreas.length > 0 &&
      !store.deliveryAreas.includes(addrCheck.normalizedKecamatan)
    ) {
      res.json({
        valid: false,
        reason: `${store.name} saat ini hanya menjangkau pengiriman ke kecamatan: ${store.deliveryAreas.join(', ')}.`,
      });
      return;
    }

    const storeCoords = await ensureStoreAccurateCoords(store);
    const buyerCoords = await resolveRealBuyerCoordinates({
      kecamatan: addrCheck.normalizedKecamatan,
      village: addrCheck.normalizedVillage,
      address: String(buyerAddress || '').trim(),
    });
    const route = await calculateAccurateRouteKm(storeCoords, buyerCoords);
    const qty = Math.max(1, Math.floor(Number(quantity) || 1));
    const shippingCost = calculateShippingCost(route.distanceKm, unit, qty);

    res.json({
      valid: true,
      distanceKm: route.distanceKm,
      estimatedMinutes: route.estimatedMinutes,
      shippingCost,
      storeCoords,
      buyerCoords,
      routeSource: route.source,
    });
  });

  app.post('/api/orders', async (req, res) => {
    reconcileExpiredQrisOrders();
    const {
      productId,
      quantity,
      buyerName,
      buyerPhone,
      buyerAddress,
      buyerVillage,
      buyerKecamatan,
      paymentMethod,
      productSnapshot,
      storeSnapshot,
    } = req.body || {};

    let product = db.products.find((p) => p.id === productId);
    if (!product && productSnapshot) {
      product = upsertProductSnapshot(productSnapshot);
    }
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    let store = db.stores.find((s) => s.id === product.storeId);
    if (!store && storeSnapshot) {
      store = upsertStoreSnapshot(storeSnapshot);
    }
    if (!store) {
      res.status(404).json({ error: 'Toko penjual tidak ditemukan.' });
      return;
    }

    const qty = Math.floor(Number(quantity));
    const minQty = getMinOrderQuantity(product);
    if (!qty || qty <= 0) {
      res.status(400).json({ error: 'Jumlah pembelian minimal 1.' });
      return;
    }
    if (qty < minQty) {
      res.status(400).json({
        error: `Minimal pembelian produk ini adalah ${minQty} ${product.unit}.`,
      });
      return;
    }
    if (qty > product.stock) {
      res.status(400).json({ error: `Stok tersedia hanya ${product.stock} ${product.unit}.` });
      return;
    }
    if (!buyerName?.trim() || !buyerPhone?.trim() || !buyerAddress?.trim() || !buyerKecamatan?.trim()) {
      res.status(400).json({ error: 'Lengkapi nama, nomor telepon, alamat, desa/kelurahan, dan kecamatan Gorontalo tujuan.' });
      return;
    }
    if (paymentMethod === 'QRIS' && store.paymentSupport === 'COD') {
      res.status(400).json({ error: 'Toko ini hanya mendukung pembayaran COD.' });
      return;
    }
    if (paymentMethod === 'COD' && store.paymentSupport === 'QRIS') {
      res.status(400).json({ error: 'Toko ini hanya mendukung pembayaran QRIS.' });
      return;
    }

    const addrCheck = validateGorontaloAddress({
      kecamatan: buyerKecamatan,
      village: buyerVillage,
      address: buyerAddress,
      requireVillage: true,
    });
    if (!addrCheck.valid) {
      res.status(400).json({ error: addrCheck.reason });
      return;
    }
    if (
      store.deliveryAreas &&
      store.deliveryAreas.length > 0 &&
      !store.deliveryAreas.includes(addrCheck.normalizedKecamatan)
    ) {
      res.status(400).json({
        error: `${store.name} saat ini hanya menjangkau pengiriman ke kecamatan: ${store.deliveryAreas.join(', ')}.`,
      });
      return;
    }

    const storeCoords = await ensureStoreAccurateCoords(store);
    const buyerCoords = await resolveRealBuyerCoordinates({
      kecamatan: addrCheck.normalizedKecamatan,
      village: addrCheck.normalizedVillage,
      address: buyerAddress.trim(),
    });
    const route = await calculateAccurateRouteKm(storeCoords, buyerCoords);
    const distanceKm = route.distanceKm;
    const shippingCost = calculateShippingCost(distanceKm, product.unit, qty);
    const subtotal = product.price * qty;
    const totalPrice = subtotal + shippingCost;
    const estimatedMinutes = route.estimatedMinutes;
    const now = Date.now();

    const initialStatus: OrderStatus =
      paymentMethod === 'QRIS' ? 'Menunggu Pembayaran' : 'Menunggu Konfirmasi';

    const order: Order = {
      id: `BT-${String(Math.floor(100000 + Math.random() * 899999))}`,
      productId: product.id,
      storeId: store.id,
      productName: product.name,
      storeName: store.name,
      storeKecamatan: store.kecamatan,
      eggType: product.eggType,
      unit: product.unit,
      unitPrice: product.price,
      quantity: qty,
      subtotal,
      shippingCost,
      totalPrice,
      distanceKm,
      estimatedMinutes,
      buyerName: buyerName.trim(),
      buyerPhone: buyerPhone.trim(),
      buyerAddress: buyerAddress.trim(),
      buyerVillage: addrCheck.normalizedVillage,
      buyerKecamatan: addrCheck.normalizedKecamatan,
      buyerLat: buyerCoords.lat,
      buyerLng: buyerCoords.lng,
      addressVerified: true,
      paymentMethod,
      status: initialStatus,
      qrisExpiresAt: paymentMethod === 'QRIS' ? now + 24 * 60 * 60 * 1000 : undefined,
      qrisImage:
        paymentMethod === 'QRIS'
          ? store.qrisImage || buildMerchantQrisSvgDataUrl(store.name, 'ID1026088812')
          : undefined,
      createdAt: now,
      updatedAt: now,
      notifications: [
        {
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: now,
          status: initialStatus,
          message:
            paymentMethod === 'QRIS'
              ? `Pesanan dibuat. Selesaikan pembayaran QRIS ke ${store.name} dalam 24 jam.`
              : `Pesanan COD berhasil dibuat dan menunggu konfirmasi dari ${store.name}.`,
        },
      ],
    };

    product.stock -= qty;
    db.orders.unshift(order);
    saveDb();

    res.status(201).json({ order, updatedStock: product.stock });
  });

  app.get('/api/orders', (req, res) => {
    reconcileExpiredQrisOrders();
    const idsParam = String(req.query.ids || '');
    const ids = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (ids.length === 0) {
      res.json({ orders: [] });
      return;
    }
    const matched = db.orders.filter((o) => ids.includes(o.id));
    res.json({ orders: matched });
  });

  app.get('/api/orders/seller', (req, res) => {
    reconcileExpiredQrisOrders();
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const matched = db.orders.filter((o) => o.storeId === seller.storeId);
    res.json({ orders: matched });
  });

  app.get('/api/orders/:id/qris-status', (req, res) => {
    reconcileExpiredQrisOrders();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    settleQrisIfPaid(order);
    res.json({ order });
  });

  app.post('/api/orders/:id/pay-qris', (req, res) => {
    reconcileExpiredQrisOrders();
    let order = db.orders.find((o) => o.id === req.params.id);
    if (!order && req.body?.orderSnapshot) {
      order = upsertOrderSnapshot(req.body.orderSnapshot);
    }
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (order.status === 'Dibatalkan') {
      res.status(400).json({ error: 'Pesanan telah dibatalkan atau batas waktu 24 jam habis.' });
      return;
    }
    if (order.status !== 'Menunggu Pembayaran') {
      res.json({ order });
      return;
    }

    const now = Date.now();
    order.status = 'Menunggu Konfirmasi';
    order.updatedAt = now;
    order.notifications.push({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      status: 'Menunggu Konfirmasi',
      message: `Pembayaran QRIS terverifikasi! Pesanan diteruskan ke ${order.storeName}.`,
    });
    saveDb();
    res.json({ order });
  });

  app.post('/api/orders/:id/cancel', (req, res) => {
    reconcileExpiredQrisOrders();
    let order = db.orders.find((o) => o.id === req.params.id);
    if (!order && req.body?.orderSnapshot) {
      order = upsertOrderSnapshot(req.body.orderSnapshot);
    }
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (!canCancelOrder(order)) {
      res.status(400).json({ error: 'Pesanan sudah diproses penjual sehingga tidak dapat dibatalkan.' });
      return;
    }

    const now = Date.now();
    order.status = 'Dibatalkan';
    order.updatedAt = now;
    order.notifications.push({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      status: 'Dibatalkan',
      message: 'Pesanan dibatalkan oleh pembeli sebelum diproses penjual.',
    });

    const product = db.products.find((p) => p.id === order.productId);
    if (product) {
      product.stock += order.quantity;
    }
    saveDb();
    res.json({ order, updatedStock: product?.stock });
  });

  app.post('/api/orders/:id/advance', (req, res) => {
    let order = db.orders.find((o) => o.id === req.params.id);
    if (!order && req.body?.orderSnapshot) {
      order = upsertOrderSnapshot(req.body.orderSnapshot);
    }
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (order.status === 'Dibatalkan' || order.status === 'Tiba di Tujuan') {
      res.json({ order });
      return;
    }

    const flow: OrderStatus[] = [
      'Menunggu Konfirmasi',
      'Dikemas',
      'Dalam Pengiriman',
      'Tiba di Tujuan',
    ];
    const currentIdx = flow.indexOf(order.status);
    if (currentIdx === -1 || currentIdx >= flow.length - 1) {
      res.json({ order });
      return;
    }

    const nextStatus = flow[currentIdx + 1];
    const now = Date.now();
    order.status = nextStatus;
    order.updatedAt = now;
    if (nextStatus === 'Dalam Pengiriman') order.shippedAt = now;
    if (nextStatus === 'Tiba di Tujuan') order.deliveredAt = now;

    const destVillageLabel = order.buyerVillage ? `${order.buyerVillage}, ` : '';
    const statusMsg: Record<string, string> = {
      Dikemas: `${order.storeName} sedang menyortir & mengemas telur pesanan Anda dengan rak/peti pelindung.`,
      'Dalam Pengiriman': `Kurir lokal Gorontalo sedang dalam perjalanan dari Kec. ${order.storeKecamatan} menuju ${destVillageLabel}Kec. ${order.buyerKecamatan} (Jarak ${order.distanceKm} km · Estimasi ${order.estimatedMinutes} menit).`,
      'Tiba di Tujuan': `Pesanan telah tiba di alamat tujuan (${order.buyerAddress}, ${destVillageLabel}Kec. ${order.buyerKecamatan}). Terima kasih telah berbelanja di BeliTelur!`,
    };

    order.notifications.push({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      status: nextStatus,
      message: statusMsg[nextStatus] || `Status diperbarui ke ${nextStatus}.`,
    });
    saveDb();
    res.json({ order });
  });

  app.get('/api/seller/chats', (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const messages = db.chats
      .filter((c) => c.storeId === seller.storeId)
      .sort((a, b) => a.timestamp - b.timestamp);
    res.json({ messages });
  });

  app.post('/api/seller/chats/reply', (req, res) => {
    const seller = getAuthSeller(req);
    if (!seller) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const { text } = req.body || {};
    if (!text?.trim()) {
      res.status(400).json({ error: 'Balasan tidak boleh kosong.' });
      return;
    }
    const replyMsg: ChatMessage = {
      id: `chat-${crypto.randomUUID().slice(0, 8)}`,
      storeId: seller.storeId,
      sender: 'seller',
      text: text.trim(),
      timestamp: Date.now(),
    };
    db.chats.push(replyMsg);
    saveDb();
    res.status(201).json({ message: replyMsg });
  });

  app.get('/api/chats/:storeId', (req, res) => {
    const messages = db.chats
      .filter((c) => c.storeId === req.params.storeId)
      .sort((a, b) => a.timestamp - b.timestamp);
    res.json({ messages });
  });

  app.post('/api/chats/:storeId', (req, res) => {
    const { text, botTopic, productId, buyerName, storeSnapshot, productSnapshot } = req.body || {};
    let store = db.stores.find((s) => s.id === req.params.storeId);
    if (!store && storeSnapshot) {
      store = upsertStoreSnapshot(storeSnapshot);
    }
    if (!store) {
      res.status(404).json({ error: 'Toko tidak ditemukan.' });
      return;
    }
    if (!text?.trim()) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }
    const now = Date.now();
    let product = productId ? db.products.find((p) => p.id === productId) : undefined;
    if (!product && productSnapshot) {
      product = upsertProductSnapshot(productSnapshot);
    }
    const buyerMsg: ChatMessage = {
      id: `chat-${crypto.randomUUID().slice(0, 8)}`,
      storeId: store.id,
      sender: 'buyer',
      text: text.trim(),
      buyerName: buyerName?.trim() || 'Pembeli Gorontalo',
      productName: product?.name,
      timestamp: now,
    };
    db.chats.push(buyerMsg);

    if (botTopic) {
      const replyText = getChatbotReply(botTopic, store, product);
      const replyMsg: ChatMessage = {
        id: `chat-${crypto.randomUUID().slice(0, 8)}`,
        storeId: store.id,
        sender: 'bot',
        text: replyText,
        timestamp: now + 200,
      };
      db.chats.push(replyMsg);
      saveDb();
      res.status(201).json({ messages: [buyerMsg, replyMsg] });
      return;
    }

    saveDb();
    res.status(201).json({ messages: [buyerMsg] });
  });

  app.post('/api/reviews', (req, res) => {
    const { orderId, productId, buyerName, rating, comment, productSnapshot, storeSnapshot } = req.body || {};
    if (!productId || !buyerName?.trim() || !comment?.trim()) {
      res.status(400).json({ error: 'Nama dan ulasan wajib diisi.' });
      return;
    }
    let product = db.products.find((p) => p.id === productId);
    if (!product && productSnapshot) {
      product = upsertProductSnapshot(productSnapshot);
    }
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    let store = db.stores.find((s) => s.id === product.storeId);
    if (!store && storeSnapshot) {
      store = upsertStoreSnapshot(storeSnapshot);
    }
    const numRating = Math.min(5, Math.max(1, Number(rating) || 5));

    const newReview: Review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      storeId: product.storeId,
      orderId: orderId || 'direct',
      buyerName: buyerName.trim(),
      rating: numRating,
      comment: comment.trim(),
      createdAt: Date.now(),
    };
    db.reviews.unshift(newReview);

    if (orderId) {
      const order = db.orders.find((o) => o.id === orderId);
      if (order) order.hasReviewed = true;
    }

    if (store) {
      const storeReviews = db.reviews.filter((r) => r.storeId === store.id);
      const sum = storeReviews.reduce((acc, r) => acc + r.rating, 0);
      store.reviewCount = storeReviews.length;
      store.rating = Math.round((sum / storeReviews.length) * 10) / 10;
    }

    saveDb();
    res.status(201).json({ review: newReview, store });
  });

  return app;
}
