import { useEffect, useState } from 'react';
import { ChatDrawer } from './components/ChatDrawer';
import { CheckoutView } from './components/CheckoutView';
import { HomeView } from './components/HomeView';
import { BeliTelurLogo } from './components/Logo';
import { MarketplaceView } from './components/MarketplaceView';
import { type AppRoute, Navbar } from './components/Navbar';
import { OrderTrackingView } from './components/OrderTrackingView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SellerAuthView } from './components/SellerAuthView';
import { SellerDashboardView } from './components/SellerDashboardView';
import { generateSeedData } from './data/seedGorontalo';
import type { Order, Product, Review, SellerProfile, Store } from './types';
import {
  LS_SELLER_TOKEN_KEY,
  clearSavedAccountToken,
  deleteCustomProductSnapshot,
  getSavedAccounts,
  getSavedBuyerOrders,
  getSavedCustomProducts,
  safeJson,
  saveAccountSnapshot,
  saveBuyerOrderSnapshot,
  saveBuyerOrdersList,
  saveCustomProductSnapshot,
  updateSavedStoreSnapshot,
} from './utils/sellerStorage';

const LS_ORDER_IDS_KEY = 'belitelur_buyer_order_ids';

function mergeWithLocalCatalog(
  baseStores: Store[],
  baseProducts: Product[],
  savedAccounts: ReturnType<typeof getSavedAccounts>,
  savedCustomProducts: Product[]
): { stores: Store[]; products: Product[] } {
  const storeMap = new Map<string, Store>();
  for (const s of baseStores) storeMap.set(s.id, s);
  for (const acc of savedAccounts) {
    if (acc?.store?.id) {
      storeMap.set(acc.store.id, acc.store);
    }
  }

  const productMap = new Map<string, Product>();
  for (const p of baseProducts) productMap.set(p.id, p);
  for (const p of savedCustomProducts) {
    if (p?.id) {
      productMap.set(p.id, p);
    }
  }

  const customStoreIds = new Set(savedAccounts.map((a) => a.store?.id).filter(Boolean));
  const customProductIds = new Set(savedCustomProducts.map((p) => p.id));

  const mergedStores = Array.from(storeMap.values()).sort((a, b) => {
    const aCustom = customStoreIds.has(a.id) ? 1 : 0;
    const bCustom = customStoreIds.has(b.id) ? 1 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;
    return 0;
  });

  const mergedProducts = Array.from(productMap.values()).sort((a, b) => {
    const aCustom = customProductIds.has(a.id) ? 1 : 0;
    const bCustom = customProductIds.has(b.id) ? 1 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;
    return 0;
  });

  return { stores: mergedStores, products: mergedProducts };
}

function mergeOrders(localOrders: Order[], serverOrders: Order[]): Order[] {
  const map = new Map<string, Order>();
  for (const o of localOrders) {
    if (o?.id) map.set(o.id, o);
  }
  for (const o of serverOrders) {
    if (!o?.id) continue;
    const prev = map.get(o.id);
    if (!prev || (o.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map.set(o.id, o);
    }
  }
  return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('beranda');
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  // Guest buyer orders persisted via localStorage + backend
  const [buyerOrders, setBuyerOrders] = useState<Order[]>(() => getSavedBuyerOrders());
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => {
    const saved = getSavedBuyerOrders();
    return saved[0]?.id || null;
  });

  // Seller auth session
  const [sellerToken, setSellerToken] = useState<string | null>(() =>
    localStorage.getItem(LS_SELLER_TOKEN_KEY)
  );
  const [seller, setSeller] = useState<SellerProfile | null>(() => {
    const tok = localStorage.getItem(LS_SELLER_TOKEN_KEY);
    if (!tok) return null;
    return getSavedAccounts().find((a) => a.token === tok)?.seller || null;
  });
  const [sellerStore, setSellerStore] = useState<Store | null>(() => {
    const tok = localStorage.getItem(LS_SELLER_TOKEN_KEY);
    if (!tok) return null;
    return getSavedAccounts().find((a) => a.token === tok)?.store || null;
  });

  // Interactive overlays & active checkout selection
  const [detailTarget, setDetailTarget] = useState<{ product: Product; store: Store } | null>(null);
  const [chatTarget, setChatTarget] = useState<{ store: Store; product?: Product } | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<{ product: Product; store: Store } | null>(null);

  // Load initial catalog, rehydrate local registered seller backups, & restore guest buyer orders
  useEffect(() => {
    const load = async () => {
      const savedAccounts = getSavedAccounts();
      const savedCustomProducts = getSavedCustomProducts();
      const savedOrders = getSavedBuyerOrders();
      const activeToken = localStorage.getItem(LS_SELLER_TOKEN_KEY);

      let fetchedStores: Store[] = [];
      let fetchedProducts: Product[] = [];
      let fetchedReviews: Review[] = [];
      let loadedCatalog = false;

      try {
        if (savedAccounts.length > 0 || savedCustomProducts.length > 0) {
          const syncRes = await fetch('/api/auth/sync-local', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              accounts: savedAccounts,
              customProducts: savedCustomProducts,
              activeToken,
            }),
          });
          if (syncRes.ok) {
            const syncData = await safeJson<{
              stores?: Store[];
              products?: Product[];
              reviews?: Review[];
              seller?: SellerProfile | null;
              store?: Store | null;
            }>(syncRes);
            if (syncData && Array.isArray(syncData.stores) && syncData.stores.length > 0) {
              fetchedStores = syncData.stores;
              fetchedProducts = Array.isArray(syncData.products) ? syncData.products : [];
              fetchedReviews = Array.isArray(syncData.reviews) ? syncData.reviews : [];
              if (syncData.seller && syncData.store) {
                setSeller(syncData.seller);
                setSellerStore(syncData.store);
              }
              loadedCatalog = true;
            }
          }
        }

        if (!loadedCatalog) {
          const res = await fetch('/api/bootstrap');
          if (res.ok) {
            const data = await safeJson<{
              stores?: Store[];
              products?: Product[];
              reviews?: Review[];
            }>(res);
            if (data && Array.isArray(data.stores) && data.stores.length > 0) {
              fetchedStores = data.stores;
              fetchedProducts = Array.isArray(data.products) ? data.products : [];
              fetchedReviews = Array.isArray(data.reviews) ? data.reviews : [];
              loadedCatalog = true;
            }
          }
        }

        const savedIdsRaw = localStorage.getItem(LS_ORDER_IDS_KEY);
        const savedIds = savedIdsRaw ? (JSON.parse(savedIdsRaw) as string[]) : [];
        const allIds = Array.from(
          new Set([...(Array.isArray(savedIds) ? savedIds : []), ...savedOrders.map((o) => o.id)])
        );

        if (allIds.length > 0) {
          const ordRes = await fetch(`/api/orders?ids=${encodeURIComponent(allIds.join(','))}`);
          if (ordRes.ok) {
            const ordData = await safeJson<{ orders?: Order[] }>(ordRes);
            if (ordData && Array.isArray(ordData.orders)) {
              const merged = mergeOrders(savedOrders, ordData.orders);
              setBuyerOrders(merged);
              saveBuyerOrdersList(merged);
              if (merged.length > 0) {
                setSelectedOrderId((prev) => prev || merged[0].id);
              }
            }
          }
        }
      } catch {
        // Fallback handled below
      } finally {
        if (!loadedCatalog) {
          const fallbackSeed = generateSeedData();
          fetchedStores = fallbackSeed.stores;
          fetchedProducts = fallbackSeed.products;
          fetchedReviews = fallbackSeed.reviews;
        }
        const mergedCatalog = mergeWithLocalCatalog(
          fetchedStores,
          fetchedProducts,
          savedAccounts,
          savedCustomProducts
        );
        setStores(mergedCatalog.stores);
        setProducts(mergedCatalog.products);
        setReviews(fetchedReviews);

        if (activeToken) {
          const localMatch = savedAccounts.find((a) => a.token === activeToken);
          if (localMatch) {
            setSeller((prev) => prev || localMatch.seller);
            setSellerStore((prev) => prev || localMatch.store);
          }
        }
        setLoading(false);
      }
    };
    load();
  }, []);

  // Restore seller session if token exists after bootstrap/sync completes (never wipe saved local accounts on cold-lambda 401)
  useEffect(() => {
    if (loading || !sellerToken) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${sellerToken}` },
    })
      .then(async (res) => {
        if (res.ok) return safeJson<{ seller?: SellerProfile; store?: Store }>(res);
        if (res.status === 401) {
          const localMatch = getSavedAccounts().find((a) => a.token === sellerToken);
          if (localMatch) {
            setSeller(localMatch.seller);
            setSellerStore(localMatch.store);
            fetch('/api/auth/sync-local', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                accounts: [localMatch],
                customProducts: getSavedCustomProducts(),
                activeToken: sellerToken,
              }),
            }).catch(() => {});
          } else {
            localStorage.removeItem(LS_SELLER_TOKEN_KEY);
            setSellerToken(null);
            setSeller(null);
            setSellerStore(null);
          }
        }
        return null;
      })
      .then((data) => {
        if (data?.seller && data?.store) {
          setSeller(data.seller);
          setSellerStore(data.store);
        }
      })
      .catch(() => {});
  }, [loading, sellerToken]);

  const handleOpenCheckout = (product: Product, store: Store) => {
    setDetailTarget(null);
    setCheckoutTarget({ product, store });
    setRoute('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderCreated = (order: Order, updatedStock: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === order.productId ? { ...p, stock: updatedStock } : p))
    );
    const nextOrders = saveBuyerOrderSnapshot(order);
    setBuyerOrders(nextOrders);
    localStorage.setItem(LS_ORDER_IDS_KEY, JSON.stringify(nextOrders.map((o) => o.id)));
    setSelectedOrderId(order.id);
  };

  const handleOrderUpdated = (updatedOrder: Order, updatedStock?: number) => {
    if (typeof updatedStock === 'number') {
      setProducts((prev) =>
        prev.map((p) => (p.id === updatedOrder.productId ? { ...p, stock: updatedStock } : p))
      );
    }
    setBuyerOrders((prev) => {
      const next = prev.some((o) => o.id === updatedOrder.id)
        ? prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        : [updatedOrder, ...prev];
      saveBuyerOrdersList(next);
      return next;
    });
  };

  const handleReviewSubmitted = (review: Review, updatedStore?: Store) => {
    setReviews((prev) => [review, ...prev]);
    if (updatedStore) {
      setStores((prev) => prev.map((s) => (s.id === updatedStore.id ? updatedStore : s)));
    }
  };

  const handleAuthSuccess = (
    token: string,
    loggedSeller: SellerProfile,
    store: Store,
    passwordHash?: string,
    clientVerifier?: string
  ) => {
    localStorage.setItem(LS_SELLER_TOKEN_KEY, token);
    saveAccountSnapshot({ seller: loggedSeller, store, passwordHash, clientVerifier, token });
    setSellerToken(token);
    setSeller(loggedSeller);
    setSellerStore(store);
    setStores((prev) => {
      const exists = prev.some((s) => s.id === store.id);
      return exists ? prev.map((s) => (s.id === store.id ? store : s)) : [store, ...prev];
    });
    setRoute('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    if (sellerToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sellerToken}` },
      }).catch(() => {});
    }
    if (seller?.id) {
      clearSavedAccountToken(seller.id);
    }
    localStorage.removeItem(LS_SELLER_TOKEN_KEY);
    setSellerToken(null);
    setSeller(null);
    setSellerStore(null);
    setRoute('beranda');
  };

  const activeOrdersCount = buyerOrders.filter(
    (o) => o.status !== 'Tiba di Tujuan' && o.status !== 'Dibatalkan'
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F3] text-[#261C12]">
      <Navbar
        activeRoute={route}
        onNavigate={(next) => {
          setRoute(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        seller={seller}
        activeOrdersCount={activeOrdersCount}
        onLogout={handleLogout}
      />

      <div className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl px-6 py-20 text-center text-sm text-[#6E5A47]">
            Memuat katalog peternak telur Desa Pilohayanga &amp; Gorontalo...
          </div>
        ) : (
          <>
            {route === 'beranda' && (
              <HomeView
                stores={stores}
                products={products}
                reviews={reviews}
                seller={seller}
                sellerStore={sellerStore}
                sellerToken={sellerToken}
                onExploreMarketplace={() => setRoute('marketplace')}
                onBecomeSeller={() => setRoute(seller ? 'dashboard' : 'daftar')}
                onOpenDashboard={() => setRoute('dashboard')}
                onViewDetail={(product, store) => setDetailTarget({ product, store })}
                onContactSeller={(store, product) => setChatTarget({ store, product })}
                onOrderNow={handleOpenCheckout}
              />
            )}

            {route === 'marketplace' && (
              <MarketplaceView
                stores={stores}
                products={products}
                reviews={reviews}
                onViewDetail={(product, store) => setDetailTarget({ product, store })}
                onContactSeller={(store, product) => setChatTarget({ store, product })}
                onOrderNow={handleOpenCheckout}
              />
            )}

            {route === 'checkout' && checkoutTarget && (
              <CheckoutView
                product={checkoutTarget.product}
                store={checkoutTarget.store}
                onBack={() => setRoute('marketplace')}
                onOrderCreated={handleOrderCreated}
                onOrderUpdated={handleOrderUpdated}
                onGoToTracking={(orderId) => {
                  setSelectedOrderId(orderId);
                  setRoute('lacak');
                }}
              />
            )}

            {route === 'lacak' && (
              <OrderTrackingView
                orders={buyerOrders}
                selectedOrderId={selectedOrderId}
                onSelectOrder={setSelectedOrderId}
                onOrderUpdated={handleOrderUpdated}
                onReviewSubmitted={handleReviewSubmitted}
                onExploreMarketplace={() => setRoute('marketplace')}
              />
            )}

            {(route === 'masuk' || route === 'daftar') && (
              <SellerAuthView
                mode={route}
                onSwitchMode={(m) => setRoute(m)}
                onAuthSuccess={handleAuthSuccess}
              />
            )}

            {route === 'dashboard' && seller && sellerStore && sellerToken && (
              <SellerDashboardView
                token={sellerToken}
                seller={seller}
                store={sellerStore}
                products={products}
                onProductAdded={(p) => {
                  saveCustomProductSnapshot(p);
                  setProducts((prev) => [p, ...prev]);
                }}
                onProductUpdated={(p) => {
                  saveCustomProductSnapshot(p);
                  setProducts((prev) => prev.map((item) => (item.id === p.id ? p : item)));
                }}
                onProductDeleted={(id) => {
                  deleteCustomProductSnapshot(id);
                  setProducts((prev) => prev.filter((item) => item.id !== id));
                }}
                onStoreUpdated={(s) => {
                  updateSavedStoreSnapshot(s);
                  setSellerStore(s);
                  setStores((prev) => prev.map((item) => (item.id === s.id ? s : item)));
                }}
                onLogout={handleLogout}
              />
            )}
          </>
        )}
      </div>

      {/* Clean Agribusiness Footer */}
      <footer className="border-t border-[#E6DFCF] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BeliTelurLogo size={44} />
            <p className="text-xs text-[#6B5846]">
              Portal Pemasaran Telur
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#6B5846]">
            <button type="button" onClick={() => setRoute('beranda')} className="hover:text-[#261C12]">
              Beranda
            </button>
            <button type="button" onClick={() => setRoute('marketplace')} className="hover:text-[#261C12]">
              Marketplace
            </button>
            <button type="button" onClick={() => setRoute('lacak')} className="hover:text-[#261C12]">
              Lacak Pesanan
            </button>
            <button type="button" onClick={() => setRoute('daftar')} className="hover:text-[#261C12]">
              Daftar Penjual
            </button>
          </div>
        </div>
      </footer>

      {detailTarget && (
        <ProductDetailModal
          product={detailTarget.product}
          store={detailTarget.store}
          reviews={reviews}
          onClose={() => setDetailTarget(null)}
          onContactSeller={(store, product) => {
            setDetailTarget(null);
            setChatTarget({ store, product });
          }}
          onOrderNow={handleOpenCheckout}
        />
      )}

      {chatTarget && (
        <ChatDrawer
          store={chatTarget.store}
          product={chatTarget.product}
          onClose={() => setChatTarget(null)}
        />
      )}
    </div>
  );
}
