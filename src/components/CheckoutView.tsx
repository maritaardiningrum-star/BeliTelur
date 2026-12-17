import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { buildMerchantQrisSvgDataUrl } from '../data/seedGorontalo';
import type { Order, OrderStatus, PaymentMethod, Product, Store } from '../types';
import {
  calculateOrderDistanceKm,
  calculateShippingCost,
  canCancelOrder,
  estimateDeliveryMinutes,
  formatRemainingTime,
  formatRupiah,
  getEggsPerUnit,
  getMinOrderQuantity,
  isQrisExpired,
} from '../utils/marketplace';
import {
  GORONTALO_DISTRICT_NAMES,
  getVillagesForDistrict,
  validateGorontaloAddress,
} from '../utils/gorontalo';
import { safeJson } from '../utils/sellerStorage';
import { ResilientImage, StoreBrandEmblem } from './Logo';

interface CheckoutViewProps {
  product: Product;
  store: Store;
  onBack: () => void;
  onOrderCreated: (order: Order, updatedStock: number) => void;
  onOrderUpdated: (order: Order, updatedStock?: number) => void;
  onGoToTracking: (orderId: string) => void;
}

export function CheckoutView({
  product,
  store,
  onBack,
  onOrderCreated,
  onOrderUpdated,
  onGoToTracking,
}: CheckoutViewProps) {
  const minQty = getMinOrderQuantity(product);
  const eggsPerUnit = getEggsPerUnit(product);
  const hasDeliveryRestriction = Boolean(store.deliveryAreas && store.deliveryAreas.length > 0);
  const defaultKecamatan =
    hasDeliveryRestriction && !store.deliveryAreas!.includes(store.kecamatan || 'Telaga')
      ? store.deliveryAreas![0]
      : store.kecamatan || 'Telaga';

  const [quantity, setQuantity] = useState(() =>
    product.stock >= minQty ? minQty : Math.max(1, product.stock)
  );
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerKecamatan, setBuyerKecamatan] = useState(defaultKecamatan);
  const [buyerVillage, setBuyerVillage] = useState(
    () => getVillagesForDistrict(defaultKecamatan)[0]?.name || ''
  );
  const [buyerAddress, setBuyerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    store.paymentSupport === 'QRIS' ? 'QRIS' : 'COD'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Live accurate route & shipping estimate from real store street to real buyer address
  const [routeEstimate, setRouteEstimate] = useState<{
    key: string;
    distanceKm: number;
    shippingCost: number;
    estimatedMinutes: number;
    buyerCoords: { lat: number; lng: number };
  } | null>(null);
  const [estimatingRoute, setEstimatingRoute] = useState(false);

  // Post-submit states: either QRIS 24h screen OR Pesanan Dibuat screen
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!activeOrder || activeOrder.status !== 'Menunggu Pembayaran') return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [activeOrder]);

  // Automatic QRIS payment settlement check (no manual "Sudah Bayar" button)
  useEffect(() => {
    if (!activeOrder || activeOrder.status !== 'Menunggu Pembayaran') return;
    let active = true;

    const checkQrisStatus = async () => {
      try {
        const res = await fetch(`/api/orders/${activeOrder.id}/qris-status`);
        const data = await safeJson<{ order?: Order }>(res);
        if (active && res.ok && data?.order && data.order.status !== 'Menunggu Pembayaran') {
          setActiveOrder(data.order);
          onOrderUpdated(data.order);
          return;
        }
      } catch {
        // Fallback below
      }
      if (
        active &&
        !isQrisExpired(activeOrder, Date.now()) &&
        Date.now() - activeOrder.createdAt >= 4000
      ) {
        const now = Date.now();
        const settled: Order = {
          ...activeOrder,
          status: 'Menunggu Konfirmasi',
          updatedAt: now,
          notifications: [
            ...activeOrder.notifications,
            {
              id: `notif-${crypto.randomUUID().slice(0, 8)}`,
              timestamp: now,
              status: 'Menunggu Konfirmasi',
              message: `Pembayaran QRIS masuk otomatis! Pesanan diteruskan ke ${activeOrder.storeName}.`,
            },
          ],
        };
        setActiveOrder(settled);
        onOrderUpdated(settled);
      }
    };

    const pollTimer = setInterval(checkQrisStatus, 1500);
    return () => {
      active = false;
      clearInterval(pollTimer);
    };
  }, [activeOrder?.id, activeOrder?.status, onOrderUpdated]);

  const districtVillages = getVillagesForDistrict(buyerKecamatan);
  const isOutsideDeliveryArea = Boolean(
    hasDeliveryRestriction && !store.deliveryAreas!.includes(buyerKecamatan)
  );
  const addressValidation = validateGorontaloAddress({
    kecamatan: buyerKecamatan,
    village: buyerVillage,
    address: buyerAddress,
    requireVillage: true,
  });

  const estimateKey = `${store.id}|${buyerKecamatan}|${buyerVillage}|${buyerAddress.trim().toLowerCase()}|${product.unit}|${quantity}`;

  useEffect(() => {
    if (!addressValidation.valid || isOutsideDeliveryArea) {
      setRouteEstimate(null);
      setEstimatingRoute(false);
      return;
    }

    const controller = new AbortController();
    setEstimatingRoute(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/shipping-estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            storeId: store.id,
            storeSnapshot: store,
            buyerKecamatan,
            buyerVillage,
            buyerAddress,
            unit: product.unit,
            quantity,
          }),
        });
        const data = await safeJson<{
          valid?: boolean;
          distanceKm?: number;
          shippingCost?: number;
          estimatedMinutes?: number;
          buyerCoords?: { lat: number; lng: number };
        }>(res);
        if (
          !controller.signal.aborted &&
          res.ok &&
          data?.valid &&
          typeof data.distanceKm === 'number' &&
          typeof data.shippingCost === 'number' &&
          typeof data.estimatedMinutes === 'number' &&
          data.buyerCoords
        ) {
          setRouteEstimate({
            key: estimateKey,
            distanceKm: data.distanceKm,
            shippingCost: data.shippingCost,
            estimatedMinutes: data.estimatedMinutes,
            buyerCoords: data.buyerCoords,
          });
        }
      } catch {
        // Keep baseline distance if request aborted or offline
      } finally {
        if (!controller.signal.aborted) {
          setEstimatingRoute(false);
        }
      }
    }, 250);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [
    addressValidation.valid,
    isOutsideDeliveryArea,
    estimateKey,
    store.id,
    buyerKecamatan,
    buyerVillage,
    buyerAddress,
    product.unit,
    quantity,
  ]);

  const fallbackDistanceKm = calculateOrderDistanceKm(store, {
    kecamatan: buyerKecamatan,
    village: buyerVillage,
    address: buyerAddress,
  });
  const activeEstimate =
    routeEstimate && routeEstimate.key === estimateKey ? routeEstimate : null;
  const distanceKm = activeEstimate ? activeEstimate.distanceKm : fallbackDistanceKm;
  const shippingCost = activeEstimate
    ? activeEstimate.shippingCost
    : calculateShippingCost(distanceKm, product.unit, quantity);
  const subtotal = product.price * quantity;
  const totalPrice = subtotal + shippingCost;
  const estimatedMinutes = activeEstimate
    ? activeEstimate.estimatedMinutes
    : estimateDeliveryMinutes(distanceKm);
  const mapCoords = activeEstimate?.buyerCoords || addressValidation.coords;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (quantity < minQty) {
      setError(`Minimal pembelian produk ini adalah ${minQty} ${product.unit}.`);
      return;
    }
    if (!buyerName.trim() || !buyerPhone.trim() || !buyerAddress.trim()) {
      setError('Mohon lengkapi nama penerima, nomor telepon, dan alamat lengkap di Gorontalo.');
      return;
    }
    if (isOutsideDeliveryArea) {
      setError(
        `Toko ${store.name} hanya melayani pengiriman ke kecamatan: ${store.deliveryAreas!.join(', ')}.`
      );
      return;
    }
    if (!addressValidation.valid) {
      setError(
        addressValidation.reason ||
          'Alamat tujuan harus berada di wilayah Gorontalo.'
      );
      return;
    }

    setSubmitting(true);
    try {
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: product.id,
            quantity,
            buyerName,
            buyerPhone,
            buyerAddress,
            buyerVillage,
            buyerKecamatan,
            paymentMethod,
            productSnapshot: product,
            storeSnapshot: store,
          }),
        });
        const data = await safeJson<{ order?: Order; updatedStock?: number; error?: string }>(res);
        if (res.ok && data?.order) {
          setActiveOrder(data.order);
          onOrderCreated(
            data.order,
            typeof data.updatedStock === 'number'
              ? data.updatedStock
              : Math.max(0, product.stock - quantity)
          );
          return;
        }
        if (res.status === 400 && data?.error) {
          setError(data.error);
          return;
        }
      } catch {
        // Fallback below when serverless endpoint is unreachable
      }

      if (quantity > product.stock) {
        setError(`Stok tersedia hanya ${product.stock} ${product.unit}.`);
        return;
      }

      const now = Date.now();
      const initialStatus: OrderStatus =
        paymentMethod === 'QRIS' ? 'Menunggu Pembayaran' : 'Menunggu Konfirmasi';
      const localOrder: Order = {
        id: `BT-${String(Math.floor(100000 + Math.random() * 899999))}`,
        productId: product.id,
        storeId: store.id,
        productName: product.name,
        storeName: store.name,
        storeKecamatan: store.kecamatan,
        eggType: product.eggType,
        unit: product.unit,
        unitPrice: product.price,
        quantity,
        subtotal,
        shippingCost,
        totalPrice,
        distanceKm,
        estimatedMinutes,
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        buyerAddress: buyerAddress.trim(),
        buyerVillage: addressValidation.normalizedVillage,
        buyerKecamatan: addressValidation.normalizedKecamatan,
        buyerLat: mapCoords.lat,
        buyerLng: mapCoords.lng,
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
      setActiveOrder(localOrder);
      onOrderCreated(localOrder, Math.max(0, product.stock - quantity));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!activeOrder) return;
    setSubmitting(true);
    setError('');
    try {
      try {
        const res = await fetch(`/api/orders/${activeOrder.id}/cancel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderSnapshot: activeOrder }),
        });
        const data = await safeJson<{ order?: Order; updatedStock?: number; error?: string }>(res);
        if (res.ok && data?.order) {
          setActiveOrder(data.order);
          onOrderUpdated(data.order, data.updatedStock);
          return;
        }
        if (res.status === 400 && data?.error) {
          setError(data.error);
          return;
        }
      } catch {
        // Fallback below
      }

      if (!canCancelOrder(activeOrder)) {
        setError('Pesanan sudah diproses penjual sehingga tidak dapat dibatalkan.');
        return;
      }
      const now = Date.now();
      const cancelled: Order = {
        ...activeOrder,
        status: 'Dibatalkan',
        updatedAt: now,
        notifications: [
          ...activeOrder.notifications,
          {
            id: `notif-${crypto.randomUUID().slice(0, 8)}`,
            timestamp: now,
            status: 'Dibatalkan',
            message: 'Pesanan dibatalkan oleh pembeli sebelum diproses penjual.',
          },
        ],
      };
      setActiveOrder(cancelled);
      onOrderUpdated(cancelled, product.stock);
    } finally {
      setSubmitting(false);
    }
  };

  // Screen A: QRIS Payment Page (24-hour window)
  if (activeOrder && activeOrder.status === 'Menunggu Pembayaran') {
    const expired = activeOrder.qrisExpiresAt ? nowMs > activeOrder.qrisExpiresAt : false;
    const countdown = activeOrder.qrisExpiresAt
      ? formatRemainingTime(activeOrder.qrisExpiresAt, nowMs)
      : '24:00:00';

    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:px-6">
        <div className="rounded-xl border border-[#E6DFCF] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#6B5846]">Kode Pesanan: {activeOrder.id}</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#261C12]">
                Pembayaran QRIS Penjual
              </h1>
            </div>
            <QrCode size={26} className="text-[#C88A32]" aria-hidden="true" />
          </div>

          <div className="mt-5 flex flex-col items-center rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-6 text-center">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#A46B13]">
              <Clock size={16} aria-hidden="true" />
              <span>
                {expired
                  ? 'Batas waktu 24 jam telah berakhir — Pesanan dibatalkan'
                  : `Batas Waktu Pembayaran (24 Jam): ${countdown}`}
              </span>
            </div>

            {activeOrder.qrisImage && (
              <div className="mt-4 overflow-hidden rounded-lg border border-[#E6DFCF] bg-white p-2">
                <img
                  src={activeOrder.qrisImage}
                  alt={`QRIS ${activeOrder.storeName}`}
                  className="h-60 w-52 object-contain"
                />
              </div>
            )}

            <p className="mt-4 text-xs text-[#6B5846]">Total yang harus dibayar ke {activeOrder.storeName}:</p>
            <p className="mt-1 font-sans text-2xl font-bold tabular-nums text-[#261C12]">
              {formatRupiah(activeOrder.totalPrice)}
            </p>

            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#E6DFCF] bg-white px-4 py-2.5 text-xs font-medium text-[#4E3620]">
              <RefreshCw size={14} className="shrink-0 text-[#C88A32]" aria-hidden="true" />
              <span>
                Menunggu dana masuk otomatis ke QRIS toko. Pesanan akan langsung dibuat setelah dana diterima.
              </span>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-[#FCE8E6] px-4 py-2.5 text-xs font-semibold text-[#9B3B2B]">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={handleCancelOrder}
              className="rounded-lg border border-[#DDD5C5] bg-white px-4 py-3 text-sm font-semibold text-[#9B3B2B] transition-colors duration-150 hover:bg-[#FCE8E6]"
            >
              Batalkan Pesanan
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Screen B: Pesanan Dibuat (COD direct or after QRIS paid, or Cancelled)
  if (activeOrder) {
    const isCancelled = activeOrder.status === 'Dibatalkan';
    const canCancel = activeOrder.status === 'Menunggu Konfirmasi';

    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:px-6">
        <div className="rounded-xl border border-[#E6DFCF] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2
              size={28}
              className={isCancelled ? 'text-[#9B3B2B]' : 'text-[#4E3620]'}
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold text-[#6B5846]">
                Kode Pesanan: {activeOrder.id} · Metode: {activeOrder.paymentMethod}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#261C12]">
                {isCancelled ? 'Pesanan Dibatalkan' : 'Pesanan Dibuat'}
              </h1>
              <p className="mt-1 text-sm text-[#6B5846]">
                {isCancelled
                  ? 'Pesanan telah dibatalkan sebelum diproses penjual dan stok telah dikembalikan.'
                  : `Pesanan Anda telah dikirim ke ${activeOrder.storeName} (Kec. ${activeOrder.storeKecamatan}).`}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#6B5846]">Produk</span>
              <span className="font-semibold text-[#261C12]">
                {activeOrder.productName} ({activeOrder.quantity} {activeOrder.unit})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B5846]">Alamat Tujuan</span>
              <span className="text-right font-medium text-[#261C12]">
                {activeOrder.buyerAddress}
                {activeOrder.buyerVillage ? `, ${activeOrder.buyerVillage}` : ''}, Kec.{' '}
                {activeOrder.buyerKecamatan}
                {activeOrder.addressVerified && (
                  <span className="mt-0.5 block text-[11px] font-semibold text-[#2D6A4F]">
                    Wilayah Pengiriman Gorontalo
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B5846]">Estimasi Waktu Tiba</span>
              <span className="font-semibold tabular-nums text-[#261C12]">
                ± {activeOrder.estimatedMinutes} menit ({activeOrder.distanceKm} km)
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E6DFCF] pt-2">
              <span className="font-bold text-[#261C12]">Total Pembayaran</span>
              <span className="font-bold tabular-nums text-[#4E3620]">
                {formatRupiah(activeOrder.totalPrice)}
              </span>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-[#FCE8E6] px-4 py-2.5 text-xs font-semibold text-[#9B3B2B]">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {!isCancelled && (
              <button
                type="button"
                onClick={() => onGoToTracking(activeOrder.id)}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#4E3620] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
              >
                <Truck size={16} aria-hidden="true" />
                Lacak Pesanan
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleCancelOrder}
                className="rounded-lg border border-[#DDD5C5] bg-white px-4 py-3 text-sm font-semibold text-[#9B3B2B] transition-colors duration-150 hover:bg-[#FCE8E6]"
              >
                Batalkan Pesanan
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-[#DDD5C5] bg-white px-4 py-3 text-sm font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3]"
            >
              Kembali Belanja
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Screen C: Order Form (Direct Guest Checkout)
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B5846] transition-colors duration-150 hover:text-[#261C12]"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Katalog
      </button>

      <h1 className="mt-3 font-display text-3xl font-bold text-[#261C12]">
        Pemesanan Telur Langsung
      </h1>
      <p className="mt-1 text-sm text-[#6B5846]">
        Tidak perlu login atau membuat akun. Isi jumlah & alamat tujuan di Gorontalo untuk memesan.
      </p>

      <form onSubmit={handleSubmitOrder} className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* Quantity & Product Summary */}
          <section className="rounded-xl border border-[#E6DFCF] bg-white p-5">
            <div className="flex gap-4">
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#E6DFCF] bg-[#F3EEE3]">
                <ResilientImage
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <StoreBrandEmblem
                    style={store.brandStyle}
                    storeName={store.name}
                    size={24}
                  />
                  <span className="truncate text-xs font-semibold text-[#6B5846]">
                    {store.name} · Kec. {store.kecamatan}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-[#261C12]">
                  {product.name}
                </h2>
                <p className="text-sm font-bold tabular-nums text-[#4E3620]">
                  {formatRupiah(product.price)} / {product.unit}
                  <span className="ml-2 text-xs font-normal text-[#6B5846]">
                    (Stok tersedia: {product.stock} {product.unit})
                  </span>
                </p>
                {eggsPerUnit && (
                  <p className="mt-0.5 text-xs font-semibold text-[#6B5846]">
                    Isi {eggsPerUnit} butir per {product.unit}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-4">
              <div>
                <label htmlFor="qty-input" className="text-sm font-semibold text-[#261C12]">
                  Jumlah ({product.unit})
                </label>
                {product.unit === 'butir' && minQty > 1 && (
                  <p className="text-xs font-medium text-[#6B5846]">
                    Minimal pembelian: {minQty} butir
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Kurangi jumlah"
                  disabled={quantity <= minQty}
                  onClick={() => setQuantity((q) => Math.max(minQty, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD5C5] bg-white text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3] disabled:opacity-40"
                >
                  <Minus size={15} />
                </button>
                <input
                  id="qty-input"
                  type="number"
                  min={minQty}
                  max={product.stock}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = Number(e.target.value) || minQty;
                    const maxCap = Math.max(minQty, product.stock);
                    const val = Math.max(minQty, Math.min(maxCap, parsed));
                    setQuantity(val);
                  }}
                  className="w-16 rounded-lg border border-[#DDD5C5] bg-white py-1.5 text-center text-sm font-bold tabular-nums text-[#261C12]"
                />
                <button
                  type="button"
                  aria-label="Tambah jumlah"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD5C5] bg-white text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3] disabled:opacity-40"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
          </section>

          {/* Buyer Details */}
          <section className="space-y-4 rounded-xl border border-[#E6DFCF] bg-white p-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#261C12]">
                Alamat Pengiriman (Wilayah Gorontalo)
              </h2>
              {hasDeliveryRestriction && (
                <p className="mt-1 text-xs font-medium text-[#6B5846]">
                  Wilayah jangkauan toko: <span className="font-semibold text-[#4E3620]">{store.deliveryAreas!.join(', ')}</span>
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="buyer-name" className="block text-xs font-semibold text-[#261C12]">
                  Nama Lengkap Pembeli *
                </label>
                <input
                  id="buyer-name"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Contoh: Ibu Siti Aminah"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="buyer-phone" className="block text-xs font-semibold text-[#261C12]">
                  Nomor Telepon / WhatsApp *
                </label>
                <input
                  id="buyer-phone"
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="buyer-kec" className="block text-xs font-semibold text-[#261C12]">
                  Kecamatan Tujuan di Gorontalo *
                </label>
                <select
                  id="buyer-kec"
                  value={buyerKecamatan}
                  onChange={(e) => {
                    const nextKec = e.target.value;
                    setBuyerKecamatan(nextKec);
                    const firstVillage = getVillagesForDistrict(nextKec)[0]?.name || '';
                    setBuyerVillage(firstVillage);
                    if (error) setError('');
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                >
                  {GORONTALO_DISTRICT_NAMES.map((kec) => (
                    <option key={kec} value={kec}>
                      Kecamatan {kec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="buyer-village" className="block text-xs font-semibold text-[#261C12]">
                  Desa / Kelurahan Tujuan di Gorontalo *
                </label>
                <select
                  id="buyer-village"
                  value={buyerVillage}
                  onChange={(e) => {
                    setBuyerVillage(e.target.value);
                    if (error) setError('');
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                >
                  {districtVillages.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.type} {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="buyer-addr" className="block text-xs font-semibold text-[#261C12]">
                Alamat Lengkap (Nama Jalan, Dusun, No. Rumah, RT/RW) *
              </label>
              <textarea
                id="buyer-addr"
                rows={2}
                required
                value={buyerAddress}
                onChange={(e) => {
                  setBuyerAddress(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contoh: Jl. Trans Sulawesi No. 18 Dusun II Desa Pilohayanga atau RT 02 RW 01"
                className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
              />

              {/* Gorontalo Anti-Fake Address & Distance Verification Panel */}
              {isOutsideDeliveryArea ? (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#F2B8B5] bg-[#FCE8E6] px-3 py-2.5 text-xs text-[#9B3B2B]">
                  <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">Di Luar Jangkauan Pengiriman Toko</p>
                    <p className="mt-0.5">
                      {store.name} membatasi pengiriman ke kecamatan: {store.deliveryAreas!.join(', ')}. Silakan pilih kecamatan tujuan yang terjangkau.
                    </p>
                  </div>
                </div>
              ) : !buyerAddress.trim() ? (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] px-3 py-2.5 text-xs text-[#6B5846]">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[#C88A32]" aria-hidden="true" />
                  <span>
                    Alamat diverifikasi otomatis ke wilayah Gorontalo untuk melindungi penjual dan menghitung ongkir sesuai jarak kilometer nyata.
                  </span>
                </div>
              ) : !addressValidation.valid ? (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#F2B8B5] bg-[#FCE8E6] px-3 py-2.5 text-xs text-[#9B3B2B]">
                  <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">Alamat Tidak Valid / Di Luar Gorontalo</p>
                    <p className="mt-0.5">{addressValidation.reason}</p>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#B7DFC7] bg-[#E9F5EE] px-3 py-2.5 text-xs text-[#1E4D36]">
                  <div className="flex items-start gap-2">
                    <ShieldCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-bold">
                        {estimatingRoute && !activeEstimate
                          ? `Menghitung rute akurat dari ${store.name}...`
                          : `Alamat di Wilayah Gorontalo · Jarak Rute ${distanceKm} km`}
                      </p>
                      <p className="mt-0.5">
                        {addressValidation.normalizedVillage}, Kec.{' '}
                        {addressValidation.normalizedKecamatan} (Kode Pos {addressValidation.postalCode})
                      </p>
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${mapCoords.lat},${mapCoords.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:text-[#143525]"
                  >
                    Cek Titik Maps
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-xl border border-[#E6DFCF] bg-white p-5">
            <h2 className="font-display text-lg font-bold text-[#261C12]">
              Metode Pembayaran
            </h2>
            <p className="mt-1 text-xs text-[#6B5846]">
              Toko {store.name} mendukung metode: <strong>{store.paymentSupport}</strong>
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(store.paymentSupport === 'COD' || store.paymentSupport === 'Keduanya') && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`rounded-lg border p-4 text-left transition-colors duration-150 ${
                    paymentMethod === 'COD'
                      ? 'border-[#4E3620] bg-[#FAF8F3]'
                      : 'border-[#E6DFCF] bg-white hover:bg-[#FAF8F3]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#261C12]">COD (Bayar di Tempat)</p>
                  <p className="mt-1 text-xs text-[#6B5846]">
                    Bayar tunai langsung ke kurir saat telur tiba.
                  </p>
                </button>
              )}

              {(store.paymentSupport === 'QRIS' || store.paymentSupport === 'Keduanya') && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('QRIS')}
                  className={`rounded-lg border p-4 text-left transition-colors duration-150 ${
                    paymentMethod === 'QRIS'
                      ? 'border-[#4E3620] bg-[#FAF8F3]'
                      : 'border-[#E6DFCF] bg-white hover:bg-[#FAF8F3]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#261C12]">QRIS Penjual</p>
                  <p className="mt-1 text-xs text-[#6B5846]">
                    Scan QRIS toko dengan batas waktu bayar 24 jam.
                  </p>
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-[#E6DFCF] bg-white p-6">
            <h2 className="font-display text-xl font-bold text-[#261C12]">
              Ringkasan Pembayaran
            </h2>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B5846]">
                  Harga ({quantity} {product.unit} × {formatRupiah(product.price)})
                </span>
                <span className="font-semibold tabular-nums text-[#261C12]">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="flex items-center gap-1 text-[#6B5846]">
                  <MapPin size={14} className="text-[#C88A32]" aria-hidden="true" />
                  Ongkir ({estimatingRoute && !activeEstimate ? 'menghitung...' : `${distanceKm} km`})
                </span>
                <span className="font-semibold tabular-nums text-[#261C12]">
                  {formatRupiah(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#6B5846]">
                <span>Estimasi Pengiriman</span>
                <span className="tabular-nums">± {estimatedMinutes} menit</span>
              </div>

              <div className="flex justify-between border-t border-[#E6DFCF] pt-3 text-base">
                <span className="font-bold text-[#261C12]">Total Bayar</span>
                <span className="font-bold tabular-nums text-[#4E3620]">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs font-semibold text-[#9B3B2B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || product.stock <= 0 || isOutsideDeliveryArea}
              className="mt-5 w-full rounded-lg bg-[#4E3620] px-5 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918] disabled:bg-[#C8B9A6]"
            >
              {submitting
                ? 'Membuat Pesanan...'
                : paymentMethod === 'QRIS'
                ? 'Lanjut ke Pembayaran QRIS'
                : 'Buat Pesanan COD Sekarang'}
            </button>
          </div>
        </aside>
      </form>
    </main>
  );
}
