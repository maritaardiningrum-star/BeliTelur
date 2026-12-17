import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { SellerProfile } from '../types';
import { BeliTelurLogo } from './Logo';

export type AppRoute =
  | 'beranda'
  | 'marketplace'
  | 'lacak'
  | 'masuk'
  | 'daftar'
  | 'dashboard'
  | 'checkout';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  seller: SellerProfile | null;
  activeOrdersCount: number;
  onLogout: () => void;
}

export function Navbar({
  activeRoute,
  onNavigate,
  seller,
  activeOrdersCount,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleGo = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFCF] bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleGo('beranda')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4E3620]"
        >
          <BeliTelurLogo size={44} />
          <span className="sr-only">BeliTelur</span>
        </button>

        {/* Zone 2: 4 Single-line Nav Links */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B5846]"
        >
          <button
            type="button"
            onClick={() => handleGo('beranda')}
            className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#261C12] ${
              activeRoute === 'beranda' ? 'font-semibold text-[#261C12] underline underline-offset-8 decoration-[#C88A32] decoration-2' : ''
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleGo('marketplace')}
            className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#261C12] ${
              activeRoute === 'marketplace' ? 'font-semibold text-[#261C12] underline underline-offset-8 decoration-[#C88A32] decoration-2' : ''
            }`}
          >
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => handleGo('lacak')}
            className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#261C12] ${
              activeRoute === 'lacak' ? 'font-semibold text-[#261C12] underline underline-offset-8 decoration-[#C88A32] decoration-2' : ''
            }`}
          >
            {activeOrdersCount > 0 ? `Lacak (${activeOrdersCount})` : 'Lacak Pesanan'}
          </button>
          {seller ? (
            <button
              type="button"
              onClick={() => handleGo('dashboard')}
              className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#261C12] ${
                activeRoute === 'dashboard' ? 'font-semibold text-[#261C12] underline underline-offset-8 decoration-[#C88A32] decoration-2' : ''
              }`}
            >
              Dashboard Toko
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleGo('masuk')}
              className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#261C12] ${
                activeRoute === 'masuk' ? 'font-semibold text-[#261C12] underline underline-offset-8 decoration-[#C88A32] decoration-2' : ''
              }`}
            >
              Masuk
            </button>
          )}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="hidden md:flex items-center shrink-0">
          {seller ? (
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-[#DDD5C5] bg-white px-4 py-2 text-xs font-semibold text-[#261C12] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F3EEE3]"
            >
              Keluar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleGo('daftar')}
              className="rounded-lg bg-[#4E3620] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#3B2918]"
            >
              Jual Telur
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
          className="md:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DFCF] text-[#261C12]"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E6DFCF] bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleGo('beranda')}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#261C12] hover:bg-[#FAF8F3]"
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleGo('marketplace')}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#261C12] hover:bg-[#FAF8F3]"
          >
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => handleGo('lacak')}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#261C12] hover:bg-[#FAF8F3]"
          >
            {activeOrdersCount > 0 ? `Lacak Pesanan (${activeOrdersCount})` : 'Lacak Pesanan'}
          </button>
          {seller ? (
            <>
              <button
                type="button"
                onClick={() => handleGo('dashboard')}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#261C12] hover:bg-[#FAF8F3]"
              >
                Dashboard Toko
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="block w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-center text-sm font-semibold text-[#261C12]"
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleGo('masuk')}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#261C12] hover:bg-[#FAF8F3]"
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => handleGo('daftar')}
                className="block w-full rounded-lg bg-[#4E3620] px-3 py-2.5 text-center text-sm font-semibold text-white"
              >
                Jual Telur
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
