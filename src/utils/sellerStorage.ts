import type { ChatMessage, Order, Product, SellerProfile, Store } from '../types';

export const LS_SELLER_TOKEN_KEY = 'belitelur_seller_token';
export const LS_SAVED_ACCOUNTS_KEY = 'belitelur_saved_accounts_v1';
export const LS_CUSTOM_PRODUCTS_KEY = 'belitelur_custom_products_v1';
export const LS_BUYER_ORDERS_KEY = 'belitelur_buyer_orders_v1';
export const LS_CHAT_MESSAGES_KEY = 'belitelur_chats_v1';

export interface SavedSellerBackup {
  seller: SellerProfile;
  store: Store;
  passwordHash: string;
  clientVerifier?: string;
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

export async function safeJson<T = Record<string, any>>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function simpleFallbackHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const combined = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0');
  return combined.repeat(4);
}

async function sha256Hex(input: string): Promise<string> {
  try {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback for non-secure contexts
  }
  return simpleFallbackHash(input);
}

export async function createClientPasswordHash(password: string): Promise<string> {
  const bytes = new Uint8Array(12);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const salt = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hash = await sha256Hex(`${salt}:${password}`);
  return `client:${salt}:${hash}`;
}

export async function verifyClientPasswordHash(password: string, stored?: string): Promise<boolean> {
  if (!stored || !stored.startsWith('client:')) return false;
  const [, salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  const computed = await sha256Hex(`${salt}:${password}`);
  return computed === hex;
}

export function getSavedAccounts(): SavedSellerBackup[] {
  const list = safeReadJson<SavedSellerBackup[]>(LS_SAVED_ACCOUNTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function getActiveAuthSync(): {
  token: string;
  seller: SellerProfile;
  store: Store;
  passwordHash: string;
} | null {
  try {
    const token = localStorage.getItem(LS_SELLER_TOKEN_KEY);
    if (!token) return null;
    const match = getSavedAccounts().find((a) => a.token === token);
    if (!match) return null;
    return {
      token,
      seller: match.seller,
      store: match.store,
      passwordHash: match.passwordHash,
    };
  } catch {
    return null;
  }
}

export function saveAccountSnapshot(entry: {
  seller: SellerProfile;
  store: Store;
  passwordHash?: string;
  clientVerifier?: string;
  token?: string;
}) {
  const existing = getSavedAccounts();
  const prev = existing.find(
    (a) =>
      a.seller.id === entry.seller.id ||
      a.seller.email.toLowerCase() === entry.seller.email.toLowerCase()
  );
  const passwordHash = entry.passwordHash || prev?.passwordHash || entry.clientVerifier || '';
  if (!passwordHash) return;

  const updated: SavedSellerBackup = {
    seller: entry.seller,
    store: entry.store,
    passwordHash,
    clientVerifier: entry.clientVerifier || prev?.clientVerifier,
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

export function getSavedBuyerOrders(): Order[] {
  const list = safeReadJson<Order[]>(LS_BUYER_ORDERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveBuyerOrderSnapshot(order: Order): Order[] {
  const existing = getSavedBuyerOrders();
  const next = [order, ...existing.filter((o) => o.id !== order.id)];
  localStorage.setItem(LS_BUYER_ORDERS_KEY, JSON.stringify(next));
  return next;
}

export function saveBuyerOrdersList(orders: Order[]) {
  localStorage.setItem(LS_BUYER_ORDERS_KEY, JSON.stringify(orders));
}

export function getSavedStoreChats(storeId: string): ChatMessage[] {
  const map = safeReadJson<Record<string, ChatMessage[]>>(LS_CHAT_MESSAGES_KEY, {});
  const list = map?.[storeId];
  return Array.isArray(list) ? [...list].sort((a, b) => a.timestamp - b.timestamp) : [];
}

export function mergeAndSaveStoreChats(storeId: string, incoming: ChatMessage[]): ChatMessage[] {
  const map = safeReadJson<Record<string, ChatMessage[]>>(LS_CHAT_MESSAGES_KEY, {});
  const existing = Array.isArray(map?.[storeId]) ? map[storeId] : [];
  const byId = new Map<string, ChatMessage>();
  for (const m of existing) {
    if (m?.id) byId.set(m.id, m);
  }
  for (const m of incoming) {
    if (m?.id) byId.set(m.id, m);
  }
  const merged = Array.from(byId.values()).sort((a, b) => a.timestamp - b.timestamp);
  try {
    localStorage.setItem(
      LS_CHAT_MESSAGES_KEY,
      JSON.stringify({ ...(map || {}), [storeId]: merged })
    );
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}
