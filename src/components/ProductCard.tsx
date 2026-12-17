import { ExternalLink, MapPin, MessageCircle, Star } from 'lucide-react';
import type { Product, Review, Store } from '../types';
import {
  formatRupiah,
  getEggsPerUnit,
  getMinOrderQuantity,
  getProductRatingStats,
} from '../utils/marketplace';
import { buildStoreGoogleMapsUrl } from '../utils/gorontalo';
import { ResilientImage, StoreBrandEmblem } from './Logo';

interface ProductCardProps {
  product: Product;
  store: Store;
  reviews?: Review[];
  distanceKm?: number;
  onViewDetail: (product: Product, store: Store) => void;
  onContactSeller: (store: Store, product: Product) => void;
  onOrderNow: (product: Product, store: Store) => void;
}

export function ProductCard({
  product,
  store,
  reviews = [],
  distanceKm,
  onViewDetail,
  onContactSeller,
  onOrderNow,
}: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 10;
  const minQty = getMinOrderQuantity(product);
  const eggsPerUnit = getEggsPerUnit(product);
  const { rating, reviewCount } = getProductRatingStats(product, store, reviews);
  const filledStars = Math.round(rating);
  const mapsUrl = buildStoreGoogleMapsUrl(store);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[#E6DFCF] bg-white transition-colors duration-150 hover:border-[#D0C5B0]">
      {/* Product Photo */}
      <button
        type="button"
        onClick={() => onViewDetail(product, store)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EEE3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E3620]"
        aria-label={`Lihat detail ${product.name}`}
      >
        <ResilientImage
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover"
        />
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        {/* Clean Unboxed Metadata */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B5846]">
          <span>{product.eggType}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              isOutOfStock
                ? 'font-semibold text-[#9B3B2B]'
                : isLowStock
                ? 'font-semibold text-[#A46B13]'
                : 'text-[#6B5846]'
            }
          >
            {isOutOfStock
              ? 'Stok Habis'
              : `Stok ${product.stock} ${product.unit}`}
          </span>
          {product.unit === 'butir' && minQty > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#4E3620]">Min. {minQty} butir</span>
            </>
          )}
          {eggsPerUnit && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#4E3620]">
                Isi {eggsPerUnit} butir/{product.unit}
              </span>
            </>
          )}
        </div>

        {/* Product Name */}
        <button
          type="button"
          onClick={() => onViewDetail(product, store)}
          className="mt-1.5 text-left focus-visible:outline-2 focus-visible:outline-[#4E3620]"
        >
          <h3 className="line-clamp-2 font-sans text-base font-semibold leading-snug text-[#261C12] hover:text-[#4E3620]">
            {product.name}
          </h3>
        </button>

        {/* Star Rating & Review Summary (clickable to open reviews) */}
        <button
          type="button"
          onClick={() => onViewDetail(product, store)}
          className="mt-1.5 inline-flex w-fit items-center gap-1.5 text-xs text-[#6B5846] hover:text-[#261C12]"
          aria-label={`Rating ${rating.toFixed(1)} dari 5 bintang, ${reviewCount} ulasan`}
        >
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={12}
                fill={star <= filledStars ? '#C88A32' : 'none'}
                stroke="#C88A32"
              />
            ))}
          </span>
          <span className="font-semibold tabular-nums text-[#261C12]">
            {rating.toFixed(1)}
          </span>
          <span className="tabular-nums">({reviewCount} ulasan)</span>
        </button>

        {/* Price */}
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="font-sans text-lg font-bold tabular-nums text-[#261C12]">
            {formatRupiah(product.price)}
          </span>
          <span className="text-xs text-[#6B5846]">/ {product.unit}</span>
        </div>

        {/* Store Brand & Gorontalo District + Maps Track Link */}
        <div className="mt-3 flex items-center gap-2.5 border-t border-[#EFEAE0] pt-3">
          <StoreBrandEmblem
            style={store.brandStyle}
            storeName={store.name}
            size={32}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#261C12]">
              {store.name}
            </p>
            <p className="flex items-center gap-1 truncate text-xs text-[#6B5846]">
              <MapPin size={12} className="shrink-0 text-[#C88A32]" aria-hidden="true" />
              <span>Kec. {store.kecamatan}</span>
              {typeof distanceKm === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{distanceKm} km</span>
                </>
              )}
            </p>
          </div>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Lacak lokasi ${store.name} di Google Maps`}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E6DFCF] bg-[#FAF8F3] px-2 py-1 text-[11px] font-semibold text-[#4E3620] transition-colors duration-150 hover:bg-[#F3EEE3]"
          >
            <ExternalLink size={11} aria-hidden="true" />
            Maps
          </a>
        </div>

        {/* Action Row */}
        <div className="mt-4 grid grid-cols-[auto_auto_1fr] gap-2">
          <button
            type="button"
            onClick={() => onViewDetail(product, store)}
            className="rounded-lg border border-[#DDD5C5] bg-white px-2.5 py-2 text-xs font-semibold text-[#261C12] whitespace-nowrap transition-colors duration-150 hover:bg-[#FAF8F3]"
          >
            Detail
          </button>
          <button
            type="button"
            onClick={() => onContactSeller(store, product)}
            aria-label={`Hubungi ${store.name}`}
            className="flex items-center justify-center rounded-lg border border-[#DDD5C5] bg-white px-2.5 py-2 text-xs font-semibold text-[#4E3620] whitespace-nowrap transition-colors duration-150 hover:bg-[#FAF8F3]"
          >
            <MessageCircle size={14} className="mr-1" aria-hidden="true" />
            Chat
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => onOrderNow(product, store)}
            className="rounded-lg bg-[#4E3620] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#3B2918] disabled:cursor-not-allowed disabled:bg-[#C8B9A6]"
          >
            {isOutOfStock ? 'Habis' : 'Pesan'}
          </button>
        </div>
      </div>
    </article>
  );
}

