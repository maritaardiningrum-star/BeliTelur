import { ExternalLink, MapPin, MessageCircle, Phone, Star, X } from 'lucide-react';
import type { Product, Review, Store } from '../types';
import {
  formatRupiah,
  getEggsPerUnit,
  getMinOrderQuantity,
  getProductRatingStats,
} from '../utils/marketplace';
import { buildStoreGoogleMapsUrl } from '../utils/gorontalo';
import { ResilientImage, StoreBrandEmblem } from './Logo';

interface ProductDetailModalProps {
  product: Product;
  store: Store;
  reviews: Review[];
  onClose: () => void;
  onContactSeller: (store: Store, product: Product) => void;
  onOrderNow: (product: Product, store: Store) => void;
}

export function ProductDetailModal({
  product,
  store,
  reviews,
  onClose,
  onContactSeller,
  onOrderNow,
}: ProductDetailModalProps) {
  const directReviews = reviews.filter((r) => r.productId === product.id);
  const storeFallbackReviews = reviews.filter(
    (r) => r.storeId === store.id && r.productId !== product.id
  );
  const displayReviews =
    directReviews.length > 0 ? directReviews : storeFallbackReviews;

  const { rating, reviewCount } = getProductRatingStats(product, store, reviews);
  const minQty = getMinOrderQuantity(product);
  const eggsPerUnit = getEggsPerUnit(product);
  const isOutOfStock = product.stock <= 0;
  const filledStars = Math.round(rating);
  const mapsUrl = buildStoreGoogleMapsUrl(store);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261C12]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#E6DFCF] bg-white shadow-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD5C5] bg-white text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3]"
        >
          <X size={18} />
        </button>

        <div className="grid gap-6 p-6 md:grid-cols-12">
          {/* Left: Image & Store Card */}
          <div className="md:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-lg border border-[#E6DFCF] bg-[#F3EEE3]">
              <ResilientImage
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Store Profile Box */}
            <div className="mt-4 rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
              <div className="flex items-center gap-3">
                <StoreBrandEmblem
                  style={store.brandStyle}
                  storeName={store.name}
                  size={40}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#261C12]">{store.name}</p>
                  <p className="text-xs text-[#6B5846]">
                    ★ {store.rating.toFixed(1)} · {store.reviewCount} ulasan toko
                  </p>
                </div>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-xs text-[#6B5846]">
                <MapPin size={14} className="mt-0.5 shrink-0 text-[#C88A32]" aria-hidden="true" />
                <span>
                  {store.streetAddress}
                  {store.houseNumber ? ` No. ${store.houseNumber}` : ''}, Kec. {store.kecamatan}, Gorontalo
                </span>
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6B5846]">
                <Phone size={13} className="shrink-0 text-[#C88A32]" aria-hidden="true" />
                <span>{store.phone}{store.altPhone ? ` / ${store.altPhone}` : ''}</span>
              </p>
              <p className="mt-1.5 text-xs text-[#6B5846]">
                Metode Pembayaran: <strong className="text-[#261C12]">{store.paymentSupport}</strong>
              </p>
              {store.deliveryAreas && store.deliveryAreas.length > 0 && (
                <p className="mt-1.5 text-xs text-[#6B5846]">
                  Jangkauan Pengiriman: <strong className="text-[#261C12]">{store.deliveryAreas.join(', ')}</strong>
                </p>
              )}

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-xs font-semibold text-[#4E3620] transition-colors duration-150 hover:bg-[#F3EEE3]"
              >
                <ExternalLink size={13} aria-hidden="true" />
                Lacak Toko di Google Maps
              </a>
            </div>
          </div>

          {/* Right: Info & Actions */}
          <div className="flex flex-col justify-between md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5846]">
                <span>{product.eggType}</span>
                <span aria-hidden="true">·</span>
                <span>Satuan: {product.unit}</span>
                <span aria-hidden="true">·</span>
                <span className={isOutOfStock ? 'font-semibold text-[#9B3B2B]' : 'font-semibold text-[#261C12]'}>
                  {isOutOfStock ? 'Stok Habis' : `Tersedia ${product.stock} ${product.unit}`}
                </span>
              </div>

              <h2
                id="detail-modal-title"
                className="mt-2 pr-8 font-display text-2xl font-bold text-[#261C12]"
              >
                {product.name}
              </h2>

              <div className="mt-2 flex items-center gap-2 text-xs text-[#6B5846]">
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={14}
                      fill={star <= filledStars ? '#C88A32' : 'none'}
                      stroke="#C88A32"
                    />
                  ))}
                </span>
                <span className="font-bold tabular-nums text-[#261C12]">
                  {rating.toFixed(1)}
                </span>
                <span>({reviewCount} ulasan pembeli)</span>
              </div>

              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="font-sans text-2xl font-bold tabular-nums text-[#4E3620]">
                  {formatRupiah(product.price)}
                </span>
                <span className="text-sm text-[#6B5846]">per {product.unit}</span>
                {product.unit === 'butir' && minQty > 1 && (
                  <span className="rounded-md bg-[#F3EEE3] px-2 py-0.5 text-xs font-semibold text-[#4E3620]">
                    Minimal pembelian {minQty} butir
                  </span>
                )}
                {eggsPerUnit && (
                  <span className="rounded-md bg-[#F3EEE3] px-2 py-0.5 text-xs font-semibold text-[#4E3620]">
                    Isi {eggsPerUnit} butir per {product.unit}
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#6B5846]">
                {product.description ||
                  `Telur ${product.eggType} segar dari ${store.name} di Kecamatan ${store.kecamatan}, Gorontalo. Disortir bersih dan siap dikirim hari ini.`}
              </p>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => onOrderNow(product, store)}
                  className="flex-1 rounded-lg bg-[#4E3620] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#3B2918] disabled:cursor-not-allowed disabled:bg-[#C8B9A6]"
                >
                  {isOutOfStock ? 'Stok Sedang Habis' : 'Pesan Sekarang'}
                </button>
                <button
                  type="button"
                  onClick={() => onContactSeller(store, product)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDD5C5] bg-white px-4 py-3 text-sm font-semibold text-[#261C12] whitespace-nowrap transition-colors duration-150 hover:bg-[#FAF8F3]"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Hubungi Penjual
                </button>
              </div>
            </div>

            {/* Product Reviews Section */}
            <div className="mt-6 border-t border-[#EFEAE0] pt-4">
              <h3 className="font-display text-base font-bold text-[#261C12]">
                Ulasan & Rating Pembeli ({displayReviews.length})
              </h3>
              {displayReviews.length === 0 ? (
                <p className="mt-2 text-xs text-[#6B5846]">
                  Belum ada ulasan untuk produk ini. Jadilah pembeli pertama yang memberi ulasan setelah pesanan tiba.
                </p>
              ) : (
                <div className="mt-3 max-h-48 space-y-2.5 overflow-y-auto pr-1">
                  {displayReviews.slice(0, 8).map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] p-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#261C12]">{rev.buyerName}</span>
                        <span className="inline-flex items-center gap-0.5 text-[#C88A32]">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} size={12} fill="#C88A32" strokeWidth={0} />
                          ))}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#6B5846]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

