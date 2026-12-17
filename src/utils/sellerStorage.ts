import type { Product, SellerProfile, Store } from '../types';

export const LS_SELLER_TOKEN_KEY = 'belitelur_seller_token';
export const LS_SAVED_ACCOUNTS_KEY = 'belitelur_saved_accounts_v1';
export const LS_CUSTOM_PRODUCTS_KEY = 'belitelur_custom_products_v1';

export interface SavedSellerBackup {
  seller: SellerProfile;
  store: Store;
  passwordHash: string;
  token?: string;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getSavedAccounts(): SavedSellerBackup[] {
  const list = safeReadJson<SavedSellerBackup[]>(LS_SAVED_ACCOUNTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveAccountSnapshot(entry: {
  seller: SellerProfile;
  store: Store;
  passwordHash?: string;
  token?: string;
}) {
  const existing = getSavedAccounts();
  const prev = existing.find(
    (a) =>
      a.seller.id === entry.seller.id ||
      a.seller.email.toLowerCase() === entry.seller.email.toLowerCase()
  );
  const passwordHash = entry.passwordHash || prev?.passwordHash || '';
  if (!passwordHash) return;

  const updated: SavedSellerBackup = {
    seller: entry.seller,
    store: entry.store,
    passwordHash,
    token: entry.token !== undefined ? entry.token : prev?.token,
  };

  const next = [
    updated,
    ...existing.filter(
      (a) =>
        a.seller.id !== entry.seller.id &&
        a.seller.email.toLowerCase() !== entry.seller.email.toLowerCase()
    ),
  ];
  localStorage.setItem(LS_SAVED_ACCOUNTS_KEY, JSON.stringify(next));
}

export function updateSavedStoreSnapshot(store: Store) {
  const existing = getSavedAccounts();
  const next = existing.map((a) => (a.store.id === store.id ? { ...a, store } : a));
  localStorage.setItem(LS_SAVED_ACCOUNTS_KEY, JSON.stringify(next));
}

export function clearSavedAccountToken(sellerId: string) {
  const existing = getSavedAccounts();
  const next = existing.map((a) =>
    a.seller.id === sellerId ? { ...a, token: undefined } : a
  );
  localStorage.setItem(LS_SAVED_ACCOUNTS_KEY, JSON.stringify(next));
}

export function getSavedCustomProducts(): Product[] {
  const list = safeReadJson<Product[]>(LS_CUSTOM_PRODUCTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomProductSnapshot(product: Product) {
  const existing = getSavedCustomProducts();
  const next = [product, ...existing.filter((p) => p.id !== product.id)];
  localStorage.setItem(LS_CUSTOM_PRODUCTS_KEY, JSON.stringify(next));
}

export function deleteCustomProductSnapshot(productId: string) {
  const existing = getSavedCustomProducts();
  const next = existing.filter((p) => p.id !== productId);
  localStorage.setItem(LS_CUSTOM_PRODUCTS_KEY, JSON.stringify(next));
}
