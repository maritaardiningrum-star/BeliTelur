import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  MessageCircle,
  Send,
  ShieldCheck,
  Store as StoreIcon,
  Truck,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/seedGorontalo';
import type { ChatMessage, Product, Review, SellerProfile, Store } from '../types';
import {
  getActiveAuthSync,
  getSavedStoreChats,
  mergeAndSaveStoreChats,
  safeJson,
} from '../utils/sellerStorage';
import { ResilientImage, StoreBrandEmblem } from './Logo';
import { ProductCard } from './ProductCard';

interface HomeViewProps {
  stores: Store[];
  products: Product[];
  reviews: Review[];
  seller: SellerProfile | null;
  sellerStore: Store | null;
  sellerToken: string | null;
  onExploreMarketplace: () => void;
  onBecomeSeller: () => void;
  onOpenDashboard: () => void;
  onViewDetail: (product: Product, store: Store) => void;
  onContactSeller: (store: Store, product: Product) => void;
  onOrderNow: (product: Product, store: Store) => void;
}

export function HomeView({
  stores,
  products,
  reviews,
  seller,
  sellerStore,
  sellerToken,
  onExploreMarketplace,
  onBecomeSeller,
  onOpenDashboard,
  onViewDetail,
  onContactSeller,
  onOrderNow,
}: HomeViewProps) {
  const [sellerChats, setSellerChats] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const fetchSellerChats = useCallback(async () => {
    if (!sellerToken || !sellerStore) return;
    const cached = getSavedStoreChats(sellerStore.id);
    if (cached.length > 0) {
      setSellerChats(cached);
    }
    try {
      const res = await fetch('/api/seller/chats', {
        headers: { Authorization: `Bearer ${sellerToken}` },
      });
      if (!res.ok) return;
      const data = await safeJson<{ messages?: ChatMessage[] }>(res);
      if (data && Array.isArray(data.messages)) {
        const merged = mergeAndSaveStoreChats(sellerStore.id, data.messages);
        setSellerChats(merged);
      }
    } catch {
      // Ignore transient network failures during background poll
    }
  }, [sellerToken, sellerStore]);

  useEffect(() => {
    if (!sellerToken || !sellerStore) {
      setSellerChats([]);
      return;
    }
    setSellerChats(getSavedStoreChats(sellerStore.id));
    fetchSellerChats();
    const timer = window.setInterval(fetchSellerChats, 3000);
    return () => window.clearInterval(timer);
  }, [sellerToken, sellerStore, fetchSellerChats]);

  const handleSendSellerReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!sellerToken || !sellerStore || !trimmed || sendingReply) return;
    setSendingReply(true);
    try {
      let sent = false;
      try {
        const res = await fetch('/api/seller/chats/reply', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sellerToken}`,
          },
          body: JSON.stringify({
            text: trimmed,
            authSync: getActiveAuthSync(),
          }),
        });
        const data = await safeJson<{ message?: ChatMessage }>(res);
        if (res.ok && data?.message) {
          const merged = mergeAndSaveStoreChats(sellerStore.id, [data.message]);
          setSellerChats(merged);
          setReplyText('');
          sent = true;
        }
      } catch {
        // Fallback below
      }

      if (!sent) {
        const fallbackMsg: ChatMessage = {
          id: `chat-${crypto.randomUUID().slice(0, 8)}`,
          storeId: sellerStore.id,
          sender: 'seller',
          text: trimmed,
          timestamp: Date.now(),
        };
        const merged = mergeAndSaveStoreChats(sellerStore.id, [fallbackMsg]);
        setSellerChats(merged);
        setReplyText('');
      }
    } finally {
      setSendingReply(false);
    }
  };

  const storeMap = new Map(stores.map((s) => [s.id, s]));

  // Curate 6 diverse in-stock featured products across different Ngawi stores
  const seenStores = new Set<string>();
  const featured: { product: Product; store: Store }[] = [];
  for (const p of products) {
    if (p.stock <= 0) continue;
    const s = storeMap.get(p.storeId);
    if (!s || seenStores.has(s.id)) continue;
    seenStores.add(s.id);
    featured.push({ product: p, store: s });
    if (featured.length >= 6) break;
  }

  const buyerMessageCount = sellerChats.filter((m) => m.sender === 'buyer').length;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {/* Section 1: Hero Split */}
      <section className="grid items-stretch gap-8 rounded-xl border border-[#3E2B19] bg-[#3E2B19] p-6 sm:p-10 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-xs font-semibold tracking-wide text-[#E4B86D]">
            Portal Pemasaran Telur
          </p>
          <h1 className="mt-3 max-w-xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-[2.55rem] [text-wrap:balance]">
            Telur segar langsung dari kandang peternak
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#E6DDD0]">
            Pantau ketersediaan stok telur secara real-time dengan harga langsung dari kandang—tanpa perlu datang ke kandang, mencari ke warung, atau menunggu balasan telepon dan SMS.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExploreMarketplace}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D49B27] px-5 py-3 text-sm font-semibold text-[#261C12] whitespace-nowrap transition-colors duration-150 hover:bg-[#E1AA3B]"
            >
              Jelajahi Produk
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBecomeSeller}
              className="inline-flex items-center gap-2 rounded-lg border border-[#6E533B] bg-[#4C3621] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#5B4128]"
            >
              {seller ? 'Kelola Toko Saya' : 'Jual Telur'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-64 w-full overflow-hidden rounded-lg border border-[#5B422B] sm:h-80 lg:h-full">
            <ResilientImage
              src={HERO_BANNER_IMAGE}
              alt="Koleksi telur ayam ras, kampung, bebek, dan puyuh segar dari peternak Desa Pilohayanga Gorontalo"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 1.5: Seller Live Chat Inbox on Beranda */}
      {seller && sellerStore && sellerToken && (
        <section
          aria-label="Chat Pembeli untuk Penjual"
          className="mt-10 rounded-xl border border-[#E6DFCF] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
            <div className="flex items-center gap-3">
              <StoreBrandEmblem
                style={sellerStore.brandStyle}
                storeName={sellerStore.name}
                size={40}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[#261C12]">
                    Chat Pembeli — {sellerStore.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#F3EEE3] px-2 py-0.5 text-xs font-semibold text-[#4E3620]">
                    <MessageCircle size={12} aria-hidden="true" />
                    {buyerMessageCount} pesan masuk
                  </span>
                </div>
                <p className="text-xs text-[#6B5846]">
                  Balas langsung pertanyaan stok, harga, maupun pengiriman dari pembeli toko Anda.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenDashboard}
              className="rounded-lg border border-[#DDD5C5] bg-white px-3.5 py-2 text-xs font-semibold text-[#4E3620] transition-colors duration-150 hover:bg-[#FAF8F3]"
            >
              Dashboard Toko
            </button>
          </div>

          <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto rounded-lg border border-[#EFEAE0] bg-[#FAF8F3] p-4">
            {sellerChats.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6B5846]">
                Belum ada pesan masuk dari pembeli untuk {sellerStore.name}. Pesan baru akan tampil otomatis di sini.
              </p>
            ) : (
              sellerChats.map((msg) => {
                const isSeller = msg.sender === 'seller';
                const isBot = msg.sender === 'bot';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isSeller ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                        isSeller
                          ? 'bg-[#4E3620] text-white'
                          : 'border border-[#E6DFCF] bg-white text-[#261C12]'
                      }`}
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className={isSeller ? 'text-[#EED39B]' : 'text-[#C88A32]'}>
                          {isSeller
                            ? `Anda (${sellerStore.name})`
                            : isBot
                              ? 'Asisten Otomatis Toko'
                              : msg.buyerName || 'Pembeli Gorontalo'}
                        </span>
                        {msg.productName && (
                          <span className="rounded bg-[#F3EEE3] px-1.5 py-0.5 text-[10px] font-medium text-[#4E3620]">
                            Produk: {msg.productName}
                          </span>
                        )}
                      </div>
                      <p>{msg.text}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendSellerReply} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Balas chat pembeli atas nama ${sellerStore.name}...`}
              aria-label="Balas chat pembeli"
              className="flex-1 rounded-lg border border-[#DDD5C5] bg-white px-3.5 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingReply || !replyText.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4E3620] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918] disabled:bg-[#C8B9A6]"
            >
              <Send size={15} aria-hidden="true" />
              Kirim Balasan
            </button>
          </form>
        </section>
      )}

      {/* Section 2: Featured Gorontalo Catalog */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6DFCF] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#261C12]">
              Pilihan Segar Hari Ini
            </h2>
            <p className="mt-1 text-sm text-[#6B5846]">
              Pantau stok telur langsung dari peternak di seluruh Gorontalo dengan satuan eceran hingga peti
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreMarketplace}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4E3620] transition-colors duration-150 hover:text-[#261C12] whitespace-nowrap"
          >
            Lihat semua {products.length} produk
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map(({ product, store }) => (
            <ProductCard
              key={product.id}
              product={product}
              store={store}
              reviews={reviews}
              onViewDetail={onViewDetail}
              onContactSeller={onContactSeller}
              onOrderNow={onOrderNow}
            />
          ))}
        </div>
      </section>

      {/* Section 3: Agribusiness Value Pillars */}
      <section className="mt-12 grid gap-6 rounded-xl border border-[#E6DFCF] bg-white p-6 sm:grid-cols-3 sm:p-8">
        <div>
          <StoreIcon size={20} className="text-[#C88A32]" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-bold text-[#261C12]">
            {stores.length} Toko Peternak Lokal
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6B5846]">
            Berbasis Gorontalo serta tersebar di seluruh kecamatan Kabupaten &amp; Kota Gorontalo.
          </p>
        </div>
        <div>
          <Truck size={20} className="text-[#C88A32]" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-bold text-[#261C12]">
            Lacak Kurir Real-Time
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6B5846]">
            Pantau pengiriman di peta Gorontalo dengan informasi stok real-time, estimasi tiba akurat, dan harga kandang stabil.
          </p>
        </div>
        <div>
          <ShieldCheck size={20} className="text-[#C88A32]" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-bold text-[#261C12]">
            COD & QRIS Otomatis
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6B5846]">
            Pembeli langsung memesan tanpa login. Pilih bayar di tempat (COD) atau pindai QRIS toko dengan verifikasi masuk otomatis.
          </p>
        </div>
      </section>
    </main>
  );
}

