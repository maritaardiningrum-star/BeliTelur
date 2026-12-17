import { useEffect, useState } from 'react';
import { ExternalLink, LogOut, Package, PlusCircle, ShieldCheck, Store as StoreIcon, Trash2, Upload } from 'lucide-react';
import { EGG_PHOTO_MAP } from '../data/seedGorontalo';
import type {
  EggType,
  EggUnit,
  Order,
  PaymentSupport,
  Product,
  SellerProfile,
  Store,
} from '../types';
import {
  EGG_TYPES,
  EGG_UNITS,
  computeSellerSummary,
  formatRupiah,
  getEggsPerUnit,
} from '../utils/marketplace';
import { GORONTALO_DISTRICT_NAMES, validateGorontaloAddress } from '../utils/gorontalo';
import {
  getActiveAuthSync,
  getSavedBuyerOrders,
  safeJson,
  saveBuyerOrderSnapshot,
} from '../utils/sellerStorage';
import { ResilientImage, StoreBrandEmblem } from './Logo';

type SellerTab = 'ringkasan' | 'produk' | 'tambah' | 'profil';

interface SellerDashboardViewProps {
  token: string;
  seller: SellerProfile;
  store: Store;
  products: Product[];
  onProductAdded: (product: Product) => void;
  onProductUpdated: (product: Product) => void;
  onProductDeleted: (productId: string) => void;
  onStoreUpdated: (store: Store) => void;
  onLogout: () => void;
}

export function SellerDashboardView({
  token,
  seller,
  store,
  products,
  onProductAdded,
  onProductUpdated,
  onProductDeleted,
  onStoreUpdated,
  onLogout,
}: SellerDashboardViewProps) {
  const [tab, setTab] = useState<SellerTab>('ringkasan');
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Add Product Form State
  const [prodName, setProdName] = useState('');
  const [eggType, setEggType] = useState<EggType>('Ayam Ras');
  const [unit, setUnit] = useState<EggUnit>('kg');
  const [price, setPrice] = useState('27500');
  const [stock, setStock] = useState('30');
  const [minOrderQty, setMinOrderQty] = useState('10');
  const [eggsPerUnit, setEggsPerUnit] = useState('30');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Edit Store Form State
  const [storeName, setStoreName] = useState(store.name);
  const [phone, setPhone] = useState(store.phone);
  const [altPhone, setAltPhone] = useState(store.altPhone || '');
  const [streetAddress, setStreetAddress] = useState(store.streetAddress);
  const [houseNumber, setHouseNumber] = useState(store.houseNumber || '');
  const [kecamatan, setKecamatan] = useState(store.kecamatan);
  const [deliveryAreas, setDeliveryAreas] = useState<string[]>(store.deliveryAreas || []);
  const [storeDesc, setStoreDesc] = useState(store.description || '');
  const [paymentSupport, setPaymentSupport] = useState<PaymentSupport>(store.paymentSupport);
  const [qrisImage, setQrisImage] = useState(store.qrisImage || '');
  const [savingStore, setSavingStore] = useState(false);

  // Inline quick stock/price/minOrderQty/eggsPerUnit edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editMinOrderQty, setEditMinOrderQty] = useState('1');
  const [editEggsPerUnit, setEditEggsPerUnit] = useState('30');

  const myProducts = products.filter((p) => p.storeId === store.id);
  const summary = computeSellerSummary(myProducts);

  useEffect(() => {
    setStoreName(store.name);
    setPhone(store.phone);
    setAltPhone(store.altPhone || '');
    setStreetAddress(store.streetAddress);
    setHouseNumber(store.houseNumber || '');
    setKecamatan(store.kecamatan);
    setDeliveryAreas(store.deliveryAreas || []);
    setStoreDesc(store.description || '');
    setPaymentSupport(store.paymentSupport);
    setQrisImage(store.qrisImage || '');
  }, [store]);

  useEffect(() => {
    const localOrders = getSavedBuyerOrders().filter((o) => o.storeId === store.id);
    if (localOrders.length > 0) {
      setSellerOrders(localOrders);
    }
    fetch('/api/orders/seller', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? safeJson<{ orders?: Order[] }>(res) : null))
      .then((data) => {
        const serverOrders = data && Array.isArray(data.orders) ? data.orders : [];
        const byId = new Map<string, Order>();
        for (const o of localOrders) byId.set(o.id, o);
        for (const o of serverOrders) {
          const prev = byId.get(o.id);
          if (!prev || (o.updatedAt || 0) >= (prev.updatedAt || 0)) {
            byId.set(o.id, o);
          }
        }
        setSellerOrders(
          Array.from(byId.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        );
      })
      .catch(() => {});
  }, [token, tab, store.id]);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!prodName.trim() || Number(price) <= 0 || Number(stock) < 0) {
      setError('Lengkapi nama produk, jenis telur, satuan, harga, dan stok.');
      return;
    }
    setSavingProduct(true);
    try {
      const normalizedMinQty =
        unit === 'butir' ? Math.max(1, Math.floor(Number(minOrderQty) || 1)) : undefined;
      const normalizedEggsPerUnit =
        unit === 'rak' || unit === 'peti'
          ? Math.max(1, Math.floor(Number(eggsPerUnit) || (unit === 'rak' ? 30 : 240)))
          : undefined;

      try {
        const res = await fetch('/api/seller/products', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: prodName,
            eggType,
            unit,
            price: Number(price),
            stock: Number(stock),
            minOrderQty: normalizedMinQty,
            eggsPerUnit: normalizedEggsPerUnit,
            description: prodDesc,
            imageUrl: prodImage || EGG_PHOTO_MAP[eggType],
            authSync: getActiveAuthSync(),
          }),
        });
        const data = await safeJson<{ product?: Product; error?: string }>(res);
        if (res.ok && data?.product) {
          onProductAdded(data.product);
          setProdName('');
          setProdDesc('');
          setProdImage('');
          setMinOrderQty('10');
          setEggsPerUnit('30');
          setFeedback('Produk baru berhasil disimpan dan langsung tayang di katalog BeliTelur!');
          setTab('produk');
          return;
        }
        if (res.status === 400 && data?.error) {
          setError(data.error);
          return;
        }
      } catch {
        // Fallback below
      }

      const localProduct: Product = {
        id: `prod-${crypto.randomUUID().slice(0, 8)}`,
        storeId: store.id,
        name: prodName.trim(),
        eggType,
        unit,
        price: Math.round(Number(price)),
        stock: Math.floor(Number(stock)),
        minOrderQty: normalizedMinQty,
        eggsPerUnit: normalizedEggsPerUnit,
        description: prodDesc.trim() || undefined,
        imageUrl: prodImage || EGG_PHOTO_MAP[eggType],
        createdAt: Date.now(),
      };
      onProductAdded(localProduct);
      setProdName('');
      setProdDesc('');
      setProdImage('');
      setMinOrderQty('10');
      setEggsPerUnit('30');
      setFeedback('Produk baru berhasil disimpan dan langsung tayang di katalog BeliTelur!');
      setTab('produk');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveInlineEdit = async (product: Product) => {
    setError('');
    const nextPrice = Number(editPrice) > 0 ? Math.round(Number(editPrice)) : product.price;
    const nextStock = Number(editStock) >= 0 ? Math.floor(Number(editStock)) : product.stock;
    const nextMinQty =
      product.unit === 'butir'
        ? Math.max(1, Math.floor(Number(editMinOrderQty) || 1))
        : undefined;
    const nextEggsPerUnit =
      product.unit === 'rak' || product.unit === 'peti'
        ? Math.max(1, Math.floor(Number(editEggsPerUnit) || (product.unit === 'rak' ? 30 : 240)))
        : undefined;

    try {
      const res = await fetch(`/api/seller/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          price: nextPrice,
          stock: nextStock,
          minOrderQty: nextMinQty,
          eggsPerUnit: nextEggsPerUnit,
          productSnapshot: product,
          authSync: getActiveAuthSync(),
        }),
      });
      const data = await safeJson<{ product?: Product }>(res);
      if (res.ok && data?.product) {
        onProductUpdated(data.product);
        setEditingId(null);
        setFeedback('Harga, stok, & ketentuan produk diperbarui.');
        return;
      }
    } catch {
      // Fallback below
    }

    onProductUpdated({
      ...product,
      price: nextPrice,
      stock: nextStock,
      minOrderQty: nextMinQty,
      eggsPerUnit: nextEggsPerUnit,
    });
    setEditingId(null);
    setFeedback('Harga, stok, & ketentuan produk diperbarui.');
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await fetch(`/api/seller/products/${productId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ authSync: getActiveAuthSync() }),
      });
    } catch {
      // Delete locally as well
    }
    onProductDeleted(productId);
    setFeedback('Produk berhasil dihapus dari toko Anda.');
  };

  const handleUpdateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const storeAddrCheck = validateGorontaloAddress({
      kecamatan,
      address: `${streetAddress.trim()}${houseNumber.trim() ? ` No. ${houseNumber.trim()}` : ''}`,
      requireVillage: false,
    });
    if (!storeAddrCheck.valid) {
      setError(storeAddrCheck.reason || 'Alamat toko harus berada di wilayah Gorontalo.');
      return;
    }

    setSavingStore(true);
    try {
      try {
        const res = await fetch('/api/seller/store', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: storeName,
            phone,
            altPhone,
            streetAddress,
            houseNumber,
            kecamatan,
            deliveryAreas,
            description: storeDesc,
            paymentSupport,
            qrisImage,
            authSync: getActiveAuthSync(),
          }),
        });
        const data = await safeJson<{ store?: Store; error?: string }>(res);
        if (res.ok && data?.store) {
          onStoreUpdated(data.store);
          setDeliveryAreas(data.store.deliveryAreas || []);
          setFeedback('Profil toko berhasil diperbarui.');
          return;
        }
        if (res.status === 400 && data?.error) {
          setError(data.error);
          return;
        }
      } catch {
        // Fallback below
      }

      const localUpdatedStore: Store = {
        ...store,
        name: storeName.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        streetAddress: streetAddress.trim(),
        houseNumber: houseNumber.trim() || undefined,
        kecamatan: storeAddrCheck.normalizedKecamatan,
        deliveryAreas: deliveryAreas.length > 0 ? deliveryAreas : undefined,
        description: storeDesc.trim() || undefined,
        paymentSupport,
        qrisImage: qrisImage || store.qrisImage,
      };
      onStoreUpdated(localUpdatedStore);
      setDeliveryAreas(localUpdatedStore.deliveryAreas || []);
      setFeedback('Profil toko berhasil diperbarui.');
    } finally {
      setSavingStore(false);
    }
  };

  const toggleDeliveryArea = (districtName: string) => {
    setDeliveryAreas((prev) =>
      prev.includes(districtName)
        ? prev.filter((d) => d !== districtName)
        : [...prev, districtName]
    );
  };

  const handleAdvanceOrder = async (orderId: string) => {
    const target = sellerOrders.find((o) => o.id === orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderSnapshot: target }),
      });
      const data = await safeJson<{ order?: Order }>(res);
      if (res.ok && data?.order) {
        saveBuyerOrderSnapshot(data.order);
        setSellerOrders((prev) => prev.map((o) => (o.id === orderId ? data.order! : o)));
        return;
      }
    } catch {
      // Fallback below
    }
    if (!target) return;
    const flow: Order['status'][] = [
      'Menunggu Konfirmasi',
      'Dikemas',
      'Dalam Pengiriman',
      'Tiba di Tujuan',
    ];
    const idx = flow.indexOf(target.status);
    if (idx !== -1 && idx < flow.length - 1) {
      const nextStatus = flow[idx + 1];
      const now = Date.now();
      const nextOrder: Order = {
        ...target,
        status: nextStatus,
        updatedAt: now,
        notifications: [
          ...target.notifications,
          {
            id: `notif-${crypto.randomUUID().slice(0, 8)}`,
            timestamp: now,
            status: nextStatus,
            message: `Status diperbarui penjual ke ${nextStatus}.`,
          },
        ],
      };
      saveBuyerOrderSnapshot(nextOrder);
      setSellerOrders((prev) => prev.map((o) => (o.id === orderId ? nextOrder : o)));
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DFCF] pb-5">
        <div className="flex items-center gap-3.5">
          <StoreBrandEmblem style={store.brandStyle} storeName={store.name} size={48} />
          <div>
            <p className="text-xs text-[#6B5846]">
              Pemilik: {seller.fullName} · Kec. {store.kecamatan}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#261C12]">
              {store.name}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-[#DDD5C5] bg-white px-4 py-2 text-xs font-semibold text-[#9B3B2B] transition-colors duration-150 hover:bg-[#FCE8E6]"
        >
          <LogOut size={14} aria-hidden="true" />
          Keluar Akun
        </button>
      </div>

      {/* Dashboard Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            { id: 'ringkasan', label: 'Ringkasan' },
            { id: 'produk', label: `Produk Saya (${myProducts.length})` },
            { id: 'tambah', label: 'Tambah Produk' },
            { id: 'profil', label: 'Profil Toko' },
          ] as { id: SellerTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setFeedback('');
              setError('');
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
              tab === t.id
                ? 'bg-[#4E3620] text-white'
                : 'border border-[#DDD5C5] bg-white text-[#261C12] hover:bg-[#FAF8F3]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <p className="mt-4 rounded-lg bg-[#E9F5EE] px-4 py-2.5 text-xs font-semibold text-[#2D6A4F]">
          {feedback}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg bg-[#FCE8E6] px-4 py-2.5 text-xs font-semibold text-[#9B3B2B]">
          {error}
        </p>
      )}

      {/* Tab 1: Ringkasan */}
      {tab === 'ringkasan' && (
        <section className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B5846]">Jumlah Produk</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#261C12]">
                {summary.totalProducts}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B5846]">Stok Telur Habis</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#9B3B2B]">
                {summary.outOfStockCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B5846]">Stok Menipis (≤ 10)</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#A46B13]">
                {summary.lowStockCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B5846]">Jenis Telur Dijual</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#4E3620]">
                {summary.eggTypesCount}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E6DFCF] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
              <h2 className="font-display text-lg font-bold text-[#261C12]">
                Pesanan Masuk Toko ({sellerOrders.length})
              </h2>
              <button
                type="button"
                onClick={() => setTab('tambah')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4E3620] px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
              >
                <PlusCircle size={14} aria-hidden="true" />
                Tambah Produk
              </button>
            </div>

            {sellerOrders.length === 0 ? (
              <p className="mt-4 text-sm text-[#6B5846]">
                Belum ada pesanan masuk. Pastikan katalog produk telur Anda lengkap dengan foto dan harga terbaru.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {sellerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#261C12]">
                        {ord.id} · {ord.productName} ({ord.quantity} {ord.unit})
                      </p>
                      <p className="text-xs text-[#6B5846]">
                        Pembeli: {ord.buyerName} ({ord.buyerPhone}) · {ord.buyerAddress},{' '}
                        {ord.buyerVillage ? `${ord.buyerVillage}, ` : ''}Kec. {ord.buyerKecamatan} ·{' '}
                        <strong>{ord.distanceKm} km</strong>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px]">
                        {ord.addressVerified && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#2D6A4F]">
                            <ShieldCheck size={12} aria-hidden="true" />
                            Alamat Wilayah Gorontalo
                          </span>
                        )}
                        {typeof ord.buyerLat === 'number' && typeof ord.buyerLng === 'number' && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${ord.buyerLat},${ord.buyerLng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#4E3620] underline underline-offset-2"
                          >
                            Cek Titik Antar Maps
                            <ExternalLink size={11} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold tabular-nums text-[#4E3620]">
                        {formatRupiah(ord.totalPrice)}
                      </span>
                      <span className="text-xs font-semibold text-[#261C12]">{ord.status}</span>
                      {ord.status !== 'Menunggu Pembayaran' &&
                        ord.status !== 'Tiba di Tujuan' &&
                        ord.status !== 'Dibatalkan' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceOrder(ord.id)}
                            className="rounded-lg bg-[#4E3620] px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
                          >
                            Proses Tahap Berikutnya
                          </button>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab 2: Produk Saya */}
      {tab === 'produk' && (
        <section className="mt-6">
          {myProducts.length === 0 ? (
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-10 text-center">
              <Package size={32} className="mx-auto text-[#C88A32]" aria-hidden="true" />
              <p className="mt-3 font-display text-lg font-bold text-[#261C12]">
                Belum Ada Produk di Toko Anda
              </p>
              <p className="mt-1 text-sm text-[#6B5846]">
                Tambahkan produk telur pertama Anda agar pembeli di Gorontalo bisa langsung memesan.
              </p>
              <button
                type="button"
                onClick={() => setTab('tambah')}
                className="mt-4 rounded-lg bg-[#4E3620] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
              >
                Tambah Produk Sekarang
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myProducts.map((p) => (
                <article
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#E6DFCF] bg-white"
                >
                  <div className="aspect-[4/3] bg-[#F3EEE3]">
                    <ResilientImage
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-xs text-[#6B5846]">
                        {p.eggType} · Satuan {p.unit}
                      </p>
                      <h3 className="mt-1 font-semibold text-[#261C12]">{p.name}</h3>
                      {editingId === p.id ? (
                        <div className="mt-3 space-y-2 rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] p-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#6B5846]">
                              Harga (Rp)
                            </label>
                            <input
                              type="number"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="mt-0.5 w-full rounded border border-[#DDD5C5] bg-white px-2 py-1 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#6B5846]">
                              Stok ({p.unit})
                            </label>
                            <input
                              type="number"
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                              className="mt-0.5 w-full rounded border border-[#DDD5C5] bg-white px-2 py-1 text-xs"
                            />
                          </div>
                          {p.unit === 'butir' && (
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6B5846]">
                                Minimal Pembelian (butir)
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={editMinOrderQty}
                                onChange={(e) => setEditMinOrderQty(e.target.value)}
                                className="mt-0.5 w-full rounded border border-[#DDD5C5] bg-white px-2 py-1 text-xs"
                              />
                            </div>
                          )}
                          {(p.unit === 'rak' || p.unit === 'peti') && (
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6B5846]">
                                Isi Telur per {p.unit === 'rak' ? 'Rak' : 'Peti'} (butir)
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={editEggsPerUnit}
                                onChange={(e) => setEditEggsPerUnit(e.target.value)}
                                className="mt-0.5 w-full rounded border border-[#DDD5C5] bg-white px-2 py-1 text-xs"
                              />
                            </div>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveInlineEdit(p)}
                              className="flex-1 rounded bg-[#4E3620] py-1 text-xs font-semibold text-white"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded border border-[#DDD5C5] bg-white px-2 py-1 text-xs"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="mt-2 flex items-baseline justify-between">
                            <span className="font-bold tabular-nums text-[#4E3620]">
                              {formatRupiah(p.price)} / {p.unit}
                            </span>
                            <span className="text-xs font-semibold tabular-nums text-[#261C12]">
                              Stok: {p.stock}
                            </span>
                          </div>
                          {p.unit === 'butir' && (p.minOrderQty || 1) > 1 && (
                            <p className="mt-1 text-xs font-medium text-[#6B5846]">
                              Min. beli {p.minOrderQty} butir
                            </p>
                          )}
                          {(p.unit === 'rak' || p.unit === 'peti') && (
                            <p className="mt-1 text-xs font-medium text-[#6B5846]">
                              Isi {getEggsPerUnit(p)} butir per {p.unit}
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-[#EFEAE0] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(p.id);
                          setEditPrice(String(p.price));
                          setEditStock(String(p.stock));
                          setEditMinOrderQty(String(p.minOrderQty || 1));
                          setEditEggsPerUnit(String(getEggsPerUnit(p) || (p.unit === 'rak' ? 30 : 240)));
                        }}
                        className="flex-1 rounded-lg border border-[#DDD5C5] bg-white py-2 text-xs font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3]"
                      >
                        Ubah Harga / Stok
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        aria-label={`Hapus ${p.name}`}
                        className="flex items-center justify-center rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-[#9B3B2B] transition-colors duration-150 hover:bg-[#FCE8E6]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Tambah Produk */}
      {tab === 'tambah' && (
        <section className="mt-6 max-w-2xl rounded-xl border border-[#E6DFCF] bg-white p-6">
          <h2 className="font-display text-xl font-bold text-[#261C12]">
            Tambah Produk Telur Baru
          </h2>
          <p className="mt-1 text-xs text-[#6B5846]">
            Produk yang disimpan akan otomatis muncul di daftar Produk Saya dan katalog publik Gorontalo.
          </p>

          <form onSubmit={handleAddProduct} className="mt-5 space-y-4">
            <div>
              <label htmlFor="add-pname" className="block text-xs font-semibold text-[#261C12]">
                Nama Produk *
              </label>
              <input
                id="add-pname"
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Contoh: Telur Ayam Ras Segar 1 Rak"
                className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-etype" className="block text-xs font-semibold text-[#261C12]">
                  Jenis Telur *
                </label>
                <select
                  id="add-etype"
                  value={eggType}
                  onChange={(e) => setEggType(e.target.value as EggType)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                >
                  {EGG_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="add-unit" className="block text-xs font-semibold text-[#261C12]">
                  Satuan *
                </label>
                <select
                  id="add-unit"
                  value={unit}
                  onChange={(e) => {
                    const nextUnit = e.target.value as EggUnit;
                    setUnit(nextUnit);
                    if (nextUnit === 'rak') {
                      setEggsPerUnit(eggType === 'Telur Puyuh' ? '90' : '30');
                    } else if (nextUnit === 'peti') {
                      setEggsPerUnit(eggType === 'Telur Puyuh' ? '450' : '240');
                    }
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                >
                  {EGG_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="add-price" className="block text-xs font-semibold text-[#261C12]">
                  Harga per Satuan (Rp) *
                </label>
                <input
                  id="add-price"
                  type="number"
                  required
                  min={100}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm tabular-nums text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="add-stock" className="block text-xs font-semibold text-[#261C12]">
                  Stok Tersedia *
                </label>
                <input
                  id="add-stock"
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm tabular-nums text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              {unit === 'butir' && (
                <div className="sm:col-span-2 rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
                  <label
                    htmlFor="add-min-order"
                    className="block text-xs font-semibold text-[#261C12]"
                  >
                    Minimal Pembelian (Butir) *
                  </label>
                  <p className="mt-0.5 text-xs text-[#6B5846]">
                    Tentukan jumlah minimal telur per pesanan untuk satuan butir agar pengiriman lebih aman dan efisien.
                  </p>
                  <input
                    id="add-min-order"
                    type="number"
                    required
                    min={1}
                    value={minOrderQty}
                    onChange={(e) => setMinOrderQty(e.target.value)}
                    placeholder="Contoh: 10"
                    className="mt-2 w-full max-w-xs rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm tabular-nums text-[#261C12]"
                  />
                </div>
              )}

              {(unit === 'rak' || unit === 'peti') && (
                <div className="sm:col-span-2 rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
                  <label
                    htmlFor="add-eggs-per-unit"
                    className="block text-xs font-semibold text-[#261C12]"
                  >
                    Isi Telur per {unit === 'rak' ? 'Rak' : 'Peti'} (Butir) *
                  </label>
                  <p className="mt-0.5 text-xs text-[#6B5846]">
                    Cantumkan jumlah telur dalam 1 {unit} (misalnya 30 butir per rak atau 240 butir per peti) agar pembeli mengetahui isi kemasannya dengan jelas.
                  </p>
                  <input
                    id="add-eggs-per-unit"
                    type="number"
                    required
                    min={1}
                    value={eggsPerUnit}
                    onChange={(e) => setEggsPerUnit(e.target.value)}
                    placeholder={unit === 'rak' ? 'Contoh: 30' : 'Contoh: 240'}
                    className="mt-2 w-full max-w-xs rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm tabular-nums text-[#261C12]"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="add-desc" className="block text-xs font-semibold text-[#261C12]">
                Deskripsi Produk (Opsional)
              </label>
              <textarea
                id="add-desc"
                rows={2}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder="Contoh: Panen pagi ini, ukuran besar merata, cangkang bersih."
                className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
              <label htmlFor="add-photo" className="block text-xs font-semibold text-[#261C12]">
                Foto Produk (Upload Gambar)
              </label>
              <p className="mt-0.5 text-xs text-[#6B5846]">
                Unggah foto produk asli Anda, atau biarkan kosong untuk memakai foto standar jenis telur.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label
                  htmlFor="add-photo"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DDD5C5] bg-white px-4 py-2 text-xs font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#F3EEE3]"
                >
                  <Upload size={14} aria-hidden="true" />
                  Pilih Gambar Produk
                  <input
                    id="add-photo"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setProdImage)}
                    className="sr-only"
                  />
                </label>
                <img
                  src={prodImage || EGG_PHOTO_MAP[eggType]}
                  alt="Pratinjau foto produk"
                  className="h-16 w-20 rounded-lg border border-[#E6DFCF] object-cover"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProduct}
              className="w-full rounded-lg bg-[#4E3620] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
            >
              {savingProduct ? 'Menyimpan Produk...' : 'Simpan & Tayangkan Produk'}
            </button>
          </form>
        </section>
      )}

      {/* Tab 4: Profil Toko */}
      {tab === 'profil' && (
        <section className="mt-6 max-w-2xl rounded-xl border border-[#E6DFCF] bg-white p-6">
          <div className="flex items-center gap-2">
            <StoreIcon size={20} className="text-[#C88A32]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#261C12]">
              Edit Profil Toko
            </h2>
          </div>

          <form onSubmit={handleUpdateStore} className="mt-5 space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#261C12]">
                Nama Toko *
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#261C12]">
                  Nomor Telepon *
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-altphone" className="block text-xs font-semibold text-[#261C12]">
                  Telepon Lain (Opsional)
                </label>
                <input
                  id="prof-altphone"
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label htmlFor="prof-street" className="block text-xs font-semibold text-[#261C12]">
                  Nama Jalan *
                </label>
                <input
                  id="prof-street"
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-no" className="block text-xs font-semibold text-[#261C12]">
                  Nomor (Opsional)
                </label>
                <input
                  id="prof-no"
                  type="text"
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  placeholder="24 (Opsional)"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-kec" className="block text-xs font-semibold text-[#261C12]">
                  Kecamatan (Gorontalo) *
                </label>
                <select
                  id="prof-kec"
                  value={kecamatan}
                  onChange={(e) => setKecamatan(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                >
                  {GORONTALO_DISTRICT_NAMES.map((kec) => (
                    <option key={kec} value={kec}>
                      {kec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="prof-desc" className="block text-xs font-semibold text-[#261C12]">
                Deskripsi Toko
              </label>
              <textarea
                id="prof-desc"
                rows={2}
                value={storeDesc}
                onChange={(e) => setStoreDesc(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-semibold text-[#261C12]">
                    Wilayah Jangkauan Pengiriman di Gorontalo (Opsional)
                  </span>
                  <p className="mt-0.5 text-xs text-[#6B5846]">
                    Pilih kecamatan di Gorontalo yang mampu Anda jangkau untuk pengantaran telur. Kosongkan bila melayani seluruh wilayah Gorontalo.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryAreas([...GORONTALO_DISTRICT_NAMES])}
                    className="rounded-md border border-[#DDD5C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4E3620] hover:bg-[#F3EEE3]"
                  >
                    Pilih Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryAreas([])}
                    className="rounded-md border border-[#DDD5C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B5846] hover:bg-[#F3EEE3]"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {GORONTALO_DISTRICT_NAMES.map((dist) => {
                  const selected = deliveryAreas.includes(dist);
                  return (
                    <label
                      key={dist}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors duration-150 ${
                        selected
                          ? 'border-[#4E3620] bg-white font-semibold text-[#261C12]'
                          : 'border-[#E6DFCF] bg-white/70 text-[#6B5846] hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleDeliveryArea(dist)}
                        className="h-3.5 w-3.5 accent-[#4E3620]"
                      />
                      <span className="truncate">{dist}</span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] font-medium text-[#6B5846]">
                {deliveryAreas.length === 0
                  ? 'Aktif: Melayani pengiriman ke seluruh wilayah Gorontalo (opsional).'
                  : `Terpilih ${deliveryAreas.length} kecamatan jangkauan: ${deliveryAreas.join(', ')}.`}
              </p>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#261C12]">
                Metode Pembayaran
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['COD', 'QRIS', 'Keduanya'] as PaymentSupport[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPaymentSupport(opt)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
                      paymentSupport === opt
                        ? 'border-[#4E3620] bg-[#4E3620] text-white'
                        : 'border-[#DDD5C5] bg-white text-[#6B5846] hover:bg-[#FAF8F3]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {(paymentSupport === 'QRIS' || paymentSupport === 'Keduanya') && (
              <div className="rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
                <label htmlFor="prof-qris" className="block text-xs font-semibold text-[#261C12]">
                  Foto QRIS Toko
                </label>
                <div className="mt-2 flex items-center gap-4">
                  <label
                    htmlFor="prof-qris"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-xs font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#F3EEE3]"
                  >
                    <Upload size={14} aria-hidden="true" />
                    Ganti Foto QRIS
                    <input
                      id="prof-qris"
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, setQrisImage)}
                      className="sr-only"
                    />
                  </label>
                  {qrisImage && (
                    <img
                      src={qrisImage}
                      alt="QRIS Toko"
                      className="h-16 w-16 rounded border border-[#E6DFCF] bg-white object-contain"
                    />
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={savingStore}
              className="w-full rounded-lg bg-[#4E3620] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
            >
              {savingStore ? 'Menyimpan...' : 'Simpan Perubahan Profil Toko'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
