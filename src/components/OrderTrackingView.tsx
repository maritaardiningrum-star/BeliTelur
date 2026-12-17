import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, Clock, ExternalLink, MapPin, RefreshCw, ShieldCheck, Star, Truck, XCircle } from 'lucide-react';
import type { Order, Review, Store } from '../types';
import { canCancelOrder, formatRemainingTime, formatRupiah } from '../utils/marketplace';
import { NGAWI_DISTRICTS, buildStoreGoogleMapsUrl, getDistrict } from '../utils/ngawi';

interface OrderTrackingViewProps {
  orders: Order[];
  selectedOrderId: string | null;
  onSelectOrder: (id: string) => void;
  onOrderUpdated: (order: Order, updatedStock?: number) => void;
  onReviewSubmitted: (review: Review, updatedStore?: Store) => void;
  onExploreMarketplace: () => void;
}

export function OrderTrackingView({
  orders,
  selectedOrderId,
  onSelectOrder,
  onOrderUpdated,
  onReviewSubmitted,
  onExploreMarketplace,
}: OrderTrackingViewProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [transitStepProgress, setTransitStepProgress] = useState(0);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSavedMsg, setReviewSavedMsg] = useState('');

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || orders[0] || null,
    [orders, selectedOrderId]
  );

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Animate courier position smoothly while Dalam Pengiriman
  useEffect(() => {
    if (!activeOrder || activeOrder.status !== 'Dalam Pengiriman') {
      setTransitStepProgress(0);
      return;
    }
    const interval = setInterval(() => {
      setTransitStepProgress((p) => (p >= 0.92 ? 0.92 : p + 0.04));
    }, 600);
    return () => clearInterval(interval);
  }, [activeOrder?.id, activeOrder?.status]);

  // Periodic real-time status progression for active orders (every 10s when not paused/cancelled)
  useEffect(() => {
    if (!activeOrder) return;
    if (
      activeOrder.status === 'Menunggu Pembayaran' ||
      activeOrder.status === 'Tiba di Tujuan' ||
      activeOrder.status === 'Dibatalkan'
    ) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/orders/${activeOrder.id}/advance`, {
          method: 'POST',
        });
        const data = await res.json();
        if (res.ok && data.order) {
          onOrderUpdated(data.order);
        }
      } catch {
        // Silent retry on next cycle
      }
    }, 10000);

    return () => clearTimeout(timer);
  }, [activeOrder?.id, activeOrder?.status, activeOrder?.updatedAt]);

  // Automatic QRIS settlement polling if order is waiting for payment
  useEffect(() => {
    if (!activeOrder || activeOrder.status !== 'Menunggu Pembayaran') return;
    let active = true;
    const poll = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${activeOrder.id}/qris-status`);
        const data = await res.json();
        if (active && res.ok && data.order && data.order.status !== 'Menunggu Pembayaran') {
          onOrderUpdated(data.order);
        }
      } catch {
        // Retry on next cycle
      }
    }, 1500);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [activeOrder?.id, activeOrder?.status, onOrderUpdated]);

  const handleCancelOrder = async (orderId: string) => {
    setSubmittingId(orderId);
    setError('');
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Tidak dapat membatalkan pesanan.');
        return;
      }
      onOrderUpdated(data.order, data.updatedStock);
    } finally {
      setSubmittingId(null);
    }
  };

  const handleManualAdvance = async (orderId: string) => {
    setSubmittingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/advance`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderUpdated(data.order);
      }
    } finally {
      setSubmittingId(null);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setError('');
    setReviewSavedMsg('');
    if (!reviewComment.trim()) {
      setError('Mohon tulis ulasan Anda terlebih dahulu.');
      return;
    }

    setSubmittingId(activeOrder.id);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: activeOrder.id,
          productId: activeOrder.productId,
          buyerName: reviewName.trim() || activeOrder.buyerName,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan ulasan.');
        return;
      }
      onReviewSubmitted(data.review, data.store);
      onOrderUpdated({ ...activeOrder, hasReviewed: true });
      setReviewComment('');
      setReviewSavedMsg('Terima kasih! Ulasan Anda telah dipublikasikan di halaman produk.');
    } finally {
      setSubmittingId(null);
    }
  };

  if (orders.length === 0) {
    return (
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-12 sm:px-6">
        <div className="rounded-xl border border-[#E6DFCF] bg-white p-10 text-center">
          <Truck size={36} className="mx-auto text-[#C88A32]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#261C12]">
            Belum Ada Riwayat Pesanan
          </h1>
          <p className="mt-2 text-sm text-[#6B5846]">
            Anda belum memiliki pesanan telur di Ngawi. Pilih telur segar dari peternak lokal untuk mulai melacak pengiriman real-time.
          </p>
          <button
            type="button"
            onClick={onExploreMarketplace}
            className="mt-5 rounded-lg bg-[#4E3620] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
          >
            Jelajahi Marketplace Telur
          </button>
        </div>
      </main>
    );
  }

  // Compute map geometry for activeOrder
  const origin = activeOrder ? getDistrict(activeOrder.storeKecamatan) : NGAWI_DISTRICTS[0];
  const dest = activeOrder ? getDistrict(activeOrder.buyerKecamatan) : NGAWI_DISTRICTS[0];

  let courierProgress = 0;
  if (activeOrder?.status === 'Dikemas') courierProgress = 0.15;
  else if (activeOrder?.status === 'Dalam Pengiriman') courierProgress = Math.max(0.25, transitStepProgress);
  else if (activeOrder?.status === 'Tiba di Tujuan') courierProgress = 1;

  const courierX = origin.mapX + (dest.mapX - origin.mapX) * courierProgress;
  const courierY = origin.mapY + (dest.mapY - origin.mapY) * courierProgress;

  const remainingEtaMinutes = activeOrder
    ? activeOrder.status === 'Tiba di Tujuan'
      ? 0
      : activeOrder.status === 'Dibatalkan'
      ? 0
      : Math.max(2, Math.round(activeOrder.estimatedMinutes * (1 - courierProgress)))
    : 0;

  const latestNotif =
    activeOrder?.notifications[activeOrder.notifications.length - 1] || null;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <div className="border-b border-[#E6DFCF] pb-4">
        <h1 className="font-display text-3xl font-bold text-[#261C12]">
          Lacak Pesanan & Riwayat Transaksi
        </h1>
        <p className="mt-1 text-sm text-[#6B5846]">
          Pantau lokasi pengiriman real-time di peta Kabupaten Ngawi, notifikasi berkala, dan beri ulasan produk.
        </p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left: Transaction History List */}
        <aside className="space-y-3 lg:col-span-4">
          <h2 className="font-display text-lg font-bold text-[#261C12]">
            Riwayat Transaksi ({orders.length})
          </h2>
          <div className="space-y-2.5">
            {orders.map((ord) => {
              const isSelected = activeOrder?.id === ord.id;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => {
                    onSelectOrder(ord.id);
                    setReviewSavedMsg('');
                    setError('');
                  }}
                  className={`w-full rounded-xl border p-4 text-left transition-colors duration-150 ${
                    isSelected
                      ? 'border-[#4E3620] bg-[#FAF8F3]'
                      : 'border-[#E6DFCF] bg-white hover:bg-[#FAF8F3]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#6B5846]">
                    <span className="font-semibold tabular-nums">{ord.id}</span>
                    <span>{ord.paymentMethod}</span>
                  </div>
                  <p className="mt-1 font-semibold text-[#261C12]">{ord.productName}</p>
                  <p className="text-xs text-[#6B5846]">
                    {ord.storeName} · {ord.quantity} {ord.unit}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        ord.status === 'Dibatalkan'
                          ? 'text-[#9B3B2B]'
                          : ord.status === 'Tiba di Tujuan'
                          ? 'text-[#2D6A4F]'
                          : 'text-[#A46B13]'
                      }`}
                    >
                      {ord.status}
                    </span>
                    <span className="font-bold tabular-nums text-[#261C12]">
                      {formatRupiah(ord.totalPrice)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Active Order Real-Time Map, Notifications, Cancel & Review */}
        {activeOrder && (
          <section className="space-y-6 lg:col-span-8">
            {/* Live Notification Banner */}
            {latestNotif && (
              <div className="flex items-start gap-3 rounded-xl border border-[#E6DFCF] bg-white p-4">
                <Bell size={18} className="mt-0.5 shrink-0 text-[#C88A32]" aria-hidden="true" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-[#6B5846]">
                    Notifikasi Pengiriman Terbaru · {new Date(latestNotif.timestamp).toLocaleTimeString('id-ID')}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#261C12]">
                    {latestNotif.message}
                  </p>
                </div>
              </div>
            )}

            {/* Real-Time Ngawi Map & ETA */}
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAE0] pb-4">
                <div>
                  <p className="text-xs text-[#6B5846]">
                    {activeOrder.storeName} (Kec. {activeOrder.storeKecamatan}) →{' '}
                    {activeOrder.buyerVillage ? `${activeOrder.buyerVillage}, ` : ''}Kec.{' '}
                    {activeOrder.buyerKecamatan}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-[#261C12]">
                      Peta Pengiriman Real-Time Ngawi
                    </h2>
                    {activeOrder.addressVerified && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F]">
                        <ShieldCheck size={14} aria-hidden="true" />
                        Rute Pengiriman Kab. Ngawi
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={buildStoreGoogleMapsUrl({
                      id: activeOrder.storeId,
                      name: activeOrder.storeName,
                      kecamatan: activeOrder.storeKecamatan,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-xs font-semibold text-[#4E3620] transition-colors duration-150 hover:bg-[#FAF8F3]"
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Lokasi Toko di Google Maps
                  </a>
                  {typeof activeOrder.buyerLat === 'number' && typeof activeOrder.buyerLng === 'number' && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${activeOrder.buyerLat},${activeOrder.buyerLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-xs font-semibold text-[#4E3620] transition-colors duration-150 hover:bg-[#FAF8F3]"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      Titik Antar Pembeli
                    </a>
                  )}
                  <div className="text-right">
                    <p className="text-xs text-[#6B5846]">Estimasi Waktu Tiba</p>
                    <p className="font-sans text-lg font-bold tabular-nums text-[#4E3620]">
                      {activeOrder.status === 'Tiba di Tujuan'
                        ? 'Sudah Tiba'
                        : activeOrder.status === 'Dibatalkan'
                        ? 'Dibatalkan'
                        : `± ${remainingEtaMinutes} menit (${activeOrder.distanceKm} km)`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive SVG Map of 19 Ngawi Districts */}
              <div className="mt-4 overflow-hidden rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] p-3">
                <svg
                  viewBox="0 0 100 95"
                  className="h-64 w-full sm:h-80"
                  role="img"
                  aria-label={`Peta pengiriman dari Kecamatan ${activeOrder.storeKecamatan} ke Kecamatan ${activeOrder.buyerKecamatan}`}
                >
                  {/* Subtle Kabupaten Ngawi territory silhouette */}
                  <path
                    d="M6 34 L18 20 L44 24 L70 32 L90 38 L92 56 L74 75 L35 86 L10 76 L4 52 Z"
                    fill="#F3EEE3"
                    stroke="#D6CCB8"
                    strokeWidth="0.7"
                  />
                  {/* Bengawan Solo / Madiun river curve */}
                  <path
                    d="M7 38 Q30 43 54 46 T88 42"
                    fill="none"
                    stroke="#D4C5A9"
                    strokeWidth="0.6"
                    strokeDasharray="1.5 1.5"
                  />
                  {/* Main Ngawi Inter-District Road Network */}
                  <g stroke="#E4D7BE" strokeWidth="0.55" fill="none">
                    <line x1="8" y1="36" x2="23" y2="47" />
                    <line x1="23" y1="47" x2="34" y2="44" />
                    <line x1="34" y1="44" x2="54" y2="46" />
                    <line x1="54" y1="46" x2="69" y2="49" />
                    <line x1="69" y1="49" x2="86" y2="52" />
                    <line x1="54" y1="46" x2="42" y2="55" />
                    <line x1="54" y1="46" x2="56" y2="63" />
                    <line x1="56" y1="63" x2="70" y2="70" />
                    <line x1="42" y1="55" x2="25" y2="74" />
                    <line x1="25" y1="74" x2="19" y2="64" />
                    <line x1="19" y1="64" x2="12" y2="73" />
                  </g>

                  {/* All 19 Ngawi Kecamatan Nodes */}
                  {NGAWI_DISTRICTS.map((d) => {
                    const isOrigin = d.name === origin.name;
                    const isDest = d.name === dest.name;
                    return (
                      <g key={d.name}>
                        <circle
                          cx={d.mapX}
                          cy={d.mapY}
                          r={isOrigin || isDest ? 1.8 : 0.9}
                          fill={isOrigin ? '#C88A32' : isDest ? '#4E3620' : '#C8B9A6'}
                        />
                        <text
                          x={d.mapX}
                          y={d.mapY - 2.2}
                          textAnchor="middle"
                          fontSize={isOrigin || isDest ? '2.8' : '2.1'}
                          fontWeight={isOrigin || isDest ? '700' : '500'}
                          fill={isOrigin || isDest ? '#261C12' : '#8A7662'}
                        >
                          {d.name}
                        </text>
                      </g>
                    );
                  })}

                  {/* Active Route Line */}
                  {activeOrder.status !== 'Dibatalkan' && (
                    <>
                      <line
                        x1={origin.mapX}
                        y1={origin.mapY}
                        x2={dest.mapX}
                        y2={dest.mapY}
                        stroke="#C88A32"
                        strokeWidth="0.9"
                        strokeDasharray="2 1.2"
                      />
                      <line
                        x1={origin.mapX}
                        y1={origin.mapY}
                        x2={courierX}
                        y2={courierY}
                        stroke="#4E3620"
                        strokeWidth="1.2"
                      />
                      {/* Moving Courier Marker */}
                      <g transform={`translate(${courierX}, ${courierY})`}>
                        <circle r="3.1" fill="#F3DFB1" stroke="#4E3620" strokeWidth="0.8" />
                        <circle r="1.2" fill="#4E3620" />
                      </g>
                    </>
                  )}
                </svg>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DFCF] pt-2 text-xs text-[#6B5846]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-[#C88A32]" aria-hidden="true" />
                    Asal: Kec. {origin.name}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Truck size={13} className="text-[#4E3620]" aria-hidden="true" />
                    Status: <strong className="text-[#261C12]">{activeOrder.status}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-[#4E3620]" aria-hidden="true" />
                    Tujuan: {activeOrder.buyerVillage ? `${activeOrder.buyerVillage}, ` : ''}Kec.{' '}
                    {dest.name}
                  </span>
                </div>
              </div>

              {/* QRIS Payment Reminder if unpaid */}
              {activeOrder.status === 'Menunggu Pembayaran' && activeOrder.qrisExpiresAt && (
                <div className="mt-5 flex flex-col items-center rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] p-5 text-center">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#A46B13]">
                    <Clock size={14} aria-hidden="true" />
                    Sisa waktu bayar QRIS (24 Jam): {formatRemainingTime(activeOrder.qrisExpiresAt, nowMs)}
                  </p>
                  {activeOrder.qrisImage && (
                    <img
                      src={activeOrder.qrisImage}
                      alt={`QRIS ${activeOrder.storeName}`}
                      className="mt-3 h-48 w-44 rounded-lg border border-[#E6DFCF] bg-white object-contain p-1"
                    />
                  )}
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#4E3620]">
                    <RefreshCw size={13} className="shrink-0 text-[#C88A32]" aria-hidden="true" />
                    Pembayaran QRIS terdeteksi otomatis begitu dana masuk ke toko.
                  </p>
                </div>
              )}

              {error && (
                <p className="mt-4 rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs font-semibold text-[#9B3B2B]">
                  {error}
                </p>
              )}

              {/* Order Controls */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {canCancelOrder(activeOrder) && (
                  <button
                    type="button"
                    disabled={submittingId === activeOrder.id}
                    onClick={() => handleCancelOrder(activeOrder.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD5C5] bg-white px-4 py-2 text-xs font-semibold text-[#9B3B2B] transition-colors duration-150 hover:bg-[#FCE8E6]"
                  >
                    <XCircle size={14} aria-hidden="true" />
                    Batalkan Pesanan
                  </button>
                )}

                {activeOrder.status !== 'Menunggu Pembayaran' &&
                  activeOrder.status !== 'Tiba di Tujuan' &&
                  activeOrder.status !== 'Dibatalkan' && (
                    <button
                      type="button"
                      disabled={submittingId === activeOrder.id}
                      onClick={() => handleManualAdvance(activeOrder.id)}
                      className="rounded-lg border border-[#DDD5C5] bg-[#FAF8F3] px-4 py-2 text-xs font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#F3EEE3]"
                    >
                      Perbarui Status Pengiriman
                    </button>
                  )}
              </div>

              {/* Timeline History */}
              <div className="mt-6 border-t border-[#EFEAE0] pt-4">
                <h3 className="text-xs font-bold tracking-wide text-[#6B5846]">
                  Riwayat Status Pengiriman
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {[...activeOrder.notifications].reverse().map((n) => (
                    <li key={n.id} className="flex items-start gap-2.5 text-xs">
                      <CheckCircle2
                        size={14}
                        className="mt-0.5 shrink-0 text-[#C88A32]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-[#261C12]">
                          {n.status} ·{' '}
                          <span className="font-normal text-[#6B5846]">
                            {new Date(n.timestamp).toLocaleTimeString('id-ID')}
                          </span>
                        </p>
                        <p className="text-[#6B5846]">{n.message}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Product Review Section */}
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-[#261C12]">
                Ulasan Produk — {activeOrder.productName}
              </h2>

              {activeOrder.hasReviewed || reviewSavedMsg ? (
                <p className="mt-2 rounded-lg bg-[#E9F5EE] px-4 py-3 text-sm font-medium text-[#2D6A4F]">
                  {reviewSavedMsg || 'Anda sudah memberikan ulasan untuk pesanan ini. Terima kasih!'}
                </p>
              ) : activeOrder.status === 'Dibatalkan' ? (
                <p className="mt-2 text-xs text-[#6B5846]">
                  Pesanan yang dibatalkan tidak dapat diberi ulasan.
                </p>
              ) : (
                <form onSubmit={handleSubmitReview} className="mt-4 space-y-3">
                  <div>
                    <span className="block text-xs font-semibold text-[#261C12]">
                      Rating Kualitas Telur
                    </span>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Beri ${star} bintang`}
                          className="p-1"
                        >
                          <Star
                            size={22}
                            fill={star <= reviewRating ? '#C88A32' : 'none'}
                            stroke="#C88A32"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rev-name" className="block text-xs font-semibold text-[#261C12]">
                      Nama Anda
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder={activeOrder.buyerName}
                      className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="rev-comment" className="block text-xs font-semibold text-[#261C12]">
                      Ulasan Anda
                    </label>
                    <textarea
                      id="rev-comment"
                      rows={2}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Bagaimana kesegaran telur dan kecepatan kurir Ngawi?"
                      className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingId === activeOrder.id}
                    className="rounded-lg bg-[#4E3620] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
                  >
                    Kirim Ulasan Produk
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
