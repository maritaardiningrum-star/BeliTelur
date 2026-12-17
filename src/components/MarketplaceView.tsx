import { useMemo, useState } from 'react';
import { ExternalLink, LocateFixed, MapPin, Search, Store as StoreIcon, X } from 'lucide-react';
import type {
  EggType,
  EggUnit,
  MarketplaceFilters,
  Product,
  Review,
  SortOption,
  Store,
} from '../types';
import { EGG_TYPES, EGG_UNITS, calculateDistanceKm, filterAndSortProducts, getEggsPerUnit } from '../utils/marketplace';
import { GORONTALO_DISTRICT_NAMES, buildStoreGoogleMapsUrl } from '../utils/gorontalo';
import { StoreBrandEmblem } from './Logo';
import { ProductCard } from './ProductCard';

interface MarketplaceViewProps {
  stores: Store[];
  products: Product[];
  reviews?: Review[];
  onViewDetail: (product: Product, store: Store) => void;
  onContactSeller: (store: Store, product?: Product) => void;
  onOrderNow: (product: Product, store: Store) => void;
}

export function MarketplaceView({
  stores,
  products,
  reviews = [],
  onViewDetail,
  onContactSeller,
  onOrderNow,
}: MarketplaceViewProps) {
  const [viewMode, setViewMode] = useState<'produk' | 'toko'>('produk');
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(18);

  const [filters, setFilters] = useState<MarketplaceFilters>({
    searchQuery: '',
    eggType: 'Semua',
    kecamatan: 'Semua',
    unit: 'Semua',
    sortBy: 'terbaru',
    userKecamatan: 'Telaga',
  });

  const filteredProducts = useMemo(() => {
    const base = filterAndSortProducts(products, stores, filters);
    if (selectedStoreId) {
      return base.filter((item) => item.store.id === selectedStoreId);
    }
    return base;
  }, [products, stores, filters, selectedStoreId]);

  const sortedStores = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return stores
      .map((store) => {
        const storeProds = products.filter((p) => p.storeId === store.id);
        const packDetails = Array.from(
          new Set(
            storeProds
              .map((p) => {
                const count = getEggsPerUnit(p);
                return count ? `1 ${p.unit} (${p.eggType}) = ${count} butir` : null;
              })
              .filter((v): v is string => Boolean(v))
          )
        );
        return {
          store,
          distanceKm: calculateDistanceKm(filters.userKecamatan, store.kecamatan),
          productCount: storeProds.length,
          packDetails,
        };
      })
      .filter(({ store }) => {
        if (filters.kecamatan !== 'Semua' && store.kecamatan !== filters.kecamatan) return false;
        if (q) {
          const hay = `${store.name} ${store.kecamatan} ${store.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        filters.sortBy === 'terdekat' ? a.distanceKm - b.distanceKm : b.store.rating - a.store.rating
      );
  }, [stores, products, filters]);

  const selectedStore = selectedStoreId
    ? stores.find((s) => s.id === selectedStoreId) || null
    : null;

  const activateNearestSearch = () => {
    setFilters((prev) => ({
      ...prev,
      sortBy: 'terdekat',
      kecamatan: 'Semua',
    }));
  };

  const resetFilters = () => {
    setSelectedStoreId(null);
    setFilters({
      searchQuery: '',
      eggType: 'Semua',
      kecamatan: 'Semua',
      unit: 'Semua',
      sortBy: 'terbaru',
      userKecamatan: 'Telaga',
    });
  };

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6DFCF] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#261C12]">
            Marketplace Telur Gorontalo
          </h1>
          <p className="mt-1 text-sm text-[#6B5846]">
            Temukan stok telur segar real-time dari {stores.length} kandang &amp; toko peternak di Desa Pilohayanga dan seluruh Gorontalo.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#E6DFCF] bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('produk')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
              viewMode === 'produk'
                ? 'bg-[#4E3620] text-white'
                : 'text-[#6B5846] hover:text-[#261C12]'
            }`}
          >
            Katalog Produk ({filteredProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('toko')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
              viewMode === 'toko'
                ? 'bg-[#4E3620] text-white'
                : 'text-[#6B5846] hover:text-[#261C12]'
            }`}
          >
            Daftar Toko ({sortedStores.length})
          </button>
        </div>
      </div>

      {/* Filter & Nearest Seller Controls */}
      <section
        aria-label="Filter dan Pencarian Marketplace"
        className="mt-6 rounded-xl border border-[#E6DFCF] bg-white p-4 sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="md:col-span-5">
            <label htmlFor="mp-search" className="block text-xs font-semibold text-[#6B5846]">
              Cari Toko atau Produk Telur
            </label>
            <div className="relative mt-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B5846]"
                aria-hidden="true"
              />
              <input
                id="mp-search"
                type="text"
                value={filters.searchQuery}
                onChange={(e) => {
                  setVisibleCount(18);
                  setFilters((f) => ({ ...f, searchQuery: e.target.value }));
                }}
                placeholder="Contoh: Ayam Ras, Pilohayanga, Telaga, Limboto..."
                className="w-full rounded-lg border border-[#DDD5C5] bg-white py-2.5 pl-9 pr-3 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
              />
            </div>
          </div>

          {/* Nearest Seller District Picker */}
          <div className="md:col-span-4">
            <label htmlFor="mp-user-kec" className="block text-xs font-semibold text-[#6B5846]">
              Lokasi Anda di Gorontalo (untuk Jarak Terdekat)
            </label>
            <div className="mt-1 flex gap-2">
              <select
                id="mp-user-kec"
                value={filters.userKecamatan}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, userKecamatan: e.target.value }))
                }
                className="w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
              >
                {GORONTALO_DISTRICT_NAMES.map((kec) => (
                  <option key={kec} value={kec}>
                    Kec. {kec}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={activateNearestSearch}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                  filters.sortBy === 'terdekat'
                    ? 'bg-[#C88A32] text-white'
                    : 'border border-[#DDD5C5] bg-[#FAF8F3] text-[#261C12] hover:bg-[#F3EEE3]'
                }`}
              >
                <LocateFixed size={14} aria-hidden="true" />
                Penjual Terdekat
              </button>
            </div>
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <label htmlFor="mp-sort" className="block text-xs font-semibold text-[#6B5846]">
              Urutkan
            </label>
            <select
              id="mp-sort"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({ ...f, sortBy: e.target.value as SortOption }))
              }
              className="mt-1 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
            >
              <option value="terbaru">Terbaru</option>
              <option value="termurah">Harga Termurah</option>
              <option value="termahal">Harga Termahal</option>
              <option value="terdekat">Penjual Terdekat</option>
            </select>
          </div>
        </div>

        {/* Secondary Filter Row */}
        <div className="mt-3 grid gap-3 border-t border-[#EFEAE0] pt-3 sm:grid-cols-4">
          <div>
            <label htmlFor="mp-eggtype" className="block text-xs font-semibold text-[#6B5846]">
              Jenis Telur
            </label>
            <select
              id="mp-eggtype"
              value={filters.eggType}
              onChange={(e) => {
                setVisibleCount(18);
                setFilters((f) => ({ ...f, eggType: e.target.value as EggType | 'Semua' }));
              }}
              className="mt-1 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
            >
              <option value="Semua">Semua Jenis Telur</option>
              {EGG_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mp-kecamatan" className="block text-xs font-semibold text-[#6B5846]">
              Daerah Penjual (Gorontalo)
            </label>
            <select
              id="mp-kecamatan"
              value={filters.kecamatan}
              onChange={(e) => {
                setVisibleCount(18);
                setFilters((f) => ({ ...f, kecamatan: e.target.value }));
              }}
              className="mt-1 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
            >
              <option value="Semua">Seluruh Wilayah Gorontalo</option>
              {GORONTALO_DISTRICT_NAMES.map((kec) => (
                <option key={kec} value={kec}>
                  Kec. {kec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mp-unit" className="block text-xs font-semibold text-[#6B5846]">
              Satuan
            </label>
            <select
              id="mp-unit"
              value={filters.unit}
              onChange={(e) => {
                setVisibleCount(18);
                setFilters((f) => ({ ...f, unit: e.target.value as EggUnit | 'Semua' }));
              }}
              className="mt-1 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
            >
              <option value="Semua">Semua Satuan</option>
              {EGG_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u.charAt(0).toUpperCase() + u.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="w-full rounded-lg border border-[#DDD5C5] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#F3EEE3]"
            >
              Reset Filter
            </button>
          </div>
        </div>

        {selectedStore && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-[#E6DFCF] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#261C12]">
            <span>
              Menampilkan produk khusus dari toko: <strong>{selectedStore.name}</strong> (Kec. {selectedStore.kecamatan})
            </span>
            <button
              type="button"
              onClick={() => setSelectedStoreId(null)}
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <X size={13} aria-hidden="true" />
              Tampilkan Semua Toko
            </button>
          </div>
        )}
      </section>

      {/* Catalog View vs Stores Directory View */}
      {viewMode === 'produk' ? (
        <section className="mt-8">
          {displayedProducts.length === 0 ? (
            <div className="rounded-xl border border-[#E6DFCF] bg-white p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#261C12]">
                Belum ada produk yang cocok dengan filter Anda
              </p>
              <p className="mt-1 text-sm text-[#6B5846]">
                Coba ubah kecamatan, jenis telur, atau reset filter pencarian.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-[#4E3620] px-4 py-2 text-xs font-semibold text-white"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {displayedProducts.map(({ product, store, distanceKm }) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    store={store}
                    reviews={reviews}
                    distanceKm={distanceKm}
                    onViewDetail={onViewDetail}
                    onContactSeller={onContactSeller}
                    onOrderNow={onOrderNow}
                  />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 18)}
                    className="rounded-lg border border-[#DDD5C5] bg-white px-6 py-2.5 text-sm font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3]"
                  >
                    Muat Lebih Banyak ({filteredProducts.length - visibleCount} produk tersisa)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sortedStores.map(({ store, distanceKm, productCount, packDetails }) => (
            <article
              key={store.id}
              className="flex flex-col justify-between rounded-xl border border-[#E6DFCF] bg-white p-5 transition-colors duration-150 hover:border-[#D0C5B0]"
            >
              <div>
                <div className="flex items-start gap-3">
                  <StoreBrandEmblem
                    style={store.brandStyle}
                    storeName={store.name}
                    size={44}
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-lg font-bold text-[#261C12]">
                      {store.name}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#6B5846]">
                      <MapPin size={12} className="shrink-0 text-[#C88A32]" aria-hidden="true" />
                      <span>
                        {store.streetAddress}
                        {store.houseNumber ? ` No. ${store.houseNumber}` : ''}, Kec. {store.kecamatan}
                      </span>
                    </p>
                  </div>
                </div>

                {store.description && (
                  <p className="mt-3 line-clamp-2 text-sm text-[#6B5846]">
                    {store.description}
                  </p>
                )}

                {packDetails.length > 0 && (
                  <p className="mt-2 text-xs font-medium text-[#4E3620]">
                    Isi kemasan: {packDetails.join(' · ')}
                  </p>
                )}

                {store.deliveryAreas && store.deliveryAreas.length > 0 && (
                  <p className="mt-1.5 text-xs text-[#6B5846]">
                    Jangkauan kirim: <strong className="text-[#261C12]">{store.deliveryAreas.join(', ')}</strong>
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B5846]">
                  <span className="font-semibold text-[#261C12] tabular-nums">
                    ★ {store.rating.toFixed(1)} ({store.reviewCount})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{distanceKm} km dari Kec. {filters.userKecamatan}</span>
                  <span aria-hidden="true">·</span>
                  <span>{productCount} produk</span>
                  <span aria-hidden="true">·</span>
                  <span>Bayar: {store.paymentSupport}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#EFEAE0] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStoreId(store.id);
                    setViewMode('produk');
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#4E3620] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#3B2918]"
                >
                  <StoreIcon size={14} aria-hidden="true" />
                  Lihat Produk
                </button>
                <a
                  href={buildStoreGoogleMapsUrl(store)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#DDD5C5] bg-white px-2.5 py-2 text-xs font-semibold text-[#4E3620] whitespace-nowrap transition-colors duration-150 hover:bg-[#FAF8F3]"
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  Lacak Maps
                </a>
                <button
                  type="button"
                  onClick={() => onContactSeller(store)}
                  className="rounded-lg border border-[#DDD5C5] bg-white px-3 py-2 text-xs font-semibold text-[#261C12] whitespace-nowrap transition-colors duration-150 hover:bg-[#FAF8F3]"
                >
                  Chat
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
