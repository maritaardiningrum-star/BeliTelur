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
  getSavedCustomProducts,
  saveAccountSnapshot,
  saveCustomProductSnapshot,
  updateSavedStoreSnapshot,
} from './utils/sellerStorage';

const LS_ORDER_IDS_KEY = 'belitelur_buyer_order_ids';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('beranda');
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  // Guest buyer orders persisted via localStorage IDs + backend
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Seller auth session
  const [sellerToken, setSellerToken] = useState<string | null>(() =>
    localStorage.getItem(LS_SELLER_TOKEN_KEY)
  );
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [sellerStore, setSellerStore] = useState<Store | null>(null);

  // Interactive overlays & active checkout selection
  const [detailTarget, setDetailTarget] = useState<{ product: Product; store: Store } | null>(null);
  const [chatTarget, setChatTarget] = useState<{ store: Store; product?: Product } | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<{ product: Product; store: Store } | null>(null);

  // Load initial catalog, rehydrate local registered seller backups, & restore guest buyer orders
  useEffect(() => {
    const load = async () => {
      let loadedCatalog = false;
      try {
        const savedAccounts = getSavedAccounts();
        const savedCustomProducts = getSavedCustomProducts();
        const activeToken = localStorage.getItem(LS_SELLER_TOKEN_KEY);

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
            const syncData = await syncRes.json();
            if (Array.isArray(syncData.stores)) setStores(syncData.stores);
            if (Array.isArray(syncData.products)) setProducts(syncData.products);
            if (Array.isArray(syncData.reviews)) setReviews(syncData.reviews);
            if (syncData.seller && syncData.store) {
              setSeller(syncData.seller);
              setSellerStore(syncData.store);
            }
            loadedCatalog = Array.isArray(syncData.stores) && syncData.stores.length > 0;
          }
        }

        if (!loadedCatalog) {
          const res = await fetch('/api/bootstrap');
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.stores)) setStores(data.stores);
            if (Array.isArray(data.products)) setProducts(data.products);
            if (Array.isArray(data.reviews)) setReviews(data.reviews);
            loadedCatalog = Array.isArray(data.stores) && data.stores.length > 0;
          }
        }

        const savedIdsRaw = localStorage.getItem(LS_ORDER_IDS_KEY);
        if (savedIdsRaw) {
          const ids = JSON.parse(savedIdsRaw) as string[];
          if (Array.isArray(ids) && ids.length > 0) {
            const ordRes = await fetch(`/api/orders?ids=${encodeURIComponent(ids.join(','))}`);
            if (ordRes.ok) {
              const ordData = await ordRes.json();
              if (Array.isArray(ordData.orders)) {
                setBuyerOrders(ordData.orders);
                if (ordData.orders.length > 0) {
                  setSelectedOrderId(ordData.orders[0].id);
                }
              }
            }
          }
        }
      } catch {
        // Fallback handled below
      } finally {
        if (!loadedCatalog) {
          const fallbackSeed = generateSeedData();
          setStores(fallbackSeed.stores);
          setProducts(fallbackSeed.products);
          setReviews(fallbackSeed.reviews);
        }
        setLoading(false);
      }
    };
    load();
  }, []);

  // Restore seller session if token exists after bootstrap/sync completes
  useEffect(() => {
    if (loading || !sellerToken) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${sellerToken}` },
    })
      .then(async (res) => {
        if (res.ok) return res.json();
        if (res.status === 401) {
          localStorage.removeItem(LS_SELLER_TOKEN_KEY);
          setSellerToken(null);
          setSeller(null);
          setSellerStore(null);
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
    setBuyerOrders((prev) => {
      const next = [order, ...prev.filter((o) => o.id !== order.id)];
      localStorage.setItem(LS_ORDER_IDS_KEY, JSON.stringify(next.map((o) => o.id)));
      return next;
    });
    setSelectedOrderId(order.id);
  };

  const handleOrderUpdated = (updatedOrder: Order, updatedStock?: number) => {
    if (typeof updatedStock === 'number') {
      setProducts((prev) =>
        prev.map((p) => (p.id === updatedOrder.productId ? { ...p, stock: updatedStock } : p))
      );
    }
    setBuyerOrders((prev) =>
      prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
    );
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
    passwordHash?: string
  ) => {
    localStorage.setItem(LS_SELLER_TOKEN_KEY, token);
    saveAccountSnapshot({ seller: loggedSeller, store, passwordHash, token });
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
