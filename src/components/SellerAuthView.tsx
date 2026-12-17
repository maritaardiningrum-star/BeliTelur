import { useState } from 'react';
import { Lock, Mail, Upload } from 'lucide-react';
import {
  buildMerchantQrisSvgDataUrl,
  buildRealPhotoLogoStyle,
} from '../data/seedGorontalo';
import type { PaymentSupport, SellerProfile, Store } from '../types';
import {
  GORONTALO_DISTRICT_NAMES,
  getStoreCoordinates,
  validateGorontaloAddress,
} from '../utils/gorontalo';
import {
  createClientPasswordHash,
  getSavedAccounts,
  getSavedCustomProducts,
  safeJson,
  verifyClientPasswordHash,
} from '../utils/sellerStorage';

interface SellerAuthViewProps {
  mode: 'masuk' | 'daftar';
  onSwitchMode: (mode: 'masuk' | 'daftar') => void;
  onAuthSuccess: (
    token: string,
    seller: SellerProfile,
    store: Store,
    passwordHash?: string,
    clientVerifier?: string
  ) => void;
}

export function SellerAuthView({
  mode,
  onSwitchMode,
  onAuthSuccess,
}: SellerAuthViewProps) {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state (Section 1: Data Akun, Section 2: Data Toko)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [kecamatan, setKecamatan] = useState('Telaga');
  const [description, setDescription] = useState('');
  const [paymentSupport, setPaymentSupport] = useState<PaymentSupport>('Keduanya');
  const [qrisImage, setQrisImage] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleQrisFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrisImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const savedCustomProducts = getSavedCustomProducts();
      const savedAccounts = getSavedAccounts();
      const localAccounts = savedAccounts.map((acc) => ({
        ...acc,
        products: savedCustomProducts.filter((p) => p.storeId === acc.store.id),
      }));
      const normalizedEmail = loginEmail.trim().toLowerCase();

      let handled = false;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: loginEmail,
            password: loginPassword,
            localAccounts,
          }),
        });
        const data = await safeJson<{
          token?: string;
          seller?: SellerProfile;
          store?: Store;
          passwordHash?: string;
          error?: string;
        }>(res);
        if (res.ok && data?.token && data?.seller && data?.store) {
          const clientVerifier = await createClientPasswordHash(loginPassword);
          onAuthSuccess(data.token, data.seller, data.store, data.passwordHash, clientVerifier);
          handled = true;
          return;
        }
        if (res.status >= 400 && res.status < 500 && data?.error) {
          // Still check local verifier in case server hash differed or account is client-only
          const localMatch = savedAccounts.find(
            (a) => a.seller.email.toLowerCase() === normalizedEmail
          );
          if (
            localMatch &&
            (await verifyClientPasswordHash(
              loginPassword,
              localMatch.clientVerifier || localMatch.passwordHash
            ))
          ) {
            const fallbackToken =
              localMatch.token || `tok-${crypto.randomUUID().replace(/-/g, '')}`;
            onAuthSuccess(
              fallbackToken,
              localMatch.seller,
              localMatch.store,
              localMatch.passwordHash,
              localMatch.clientVerifier
            );
            handled = true;
            return;
          }
          setError(data.error);
          handled = true;
          return;
        }
      } catch {
        // Fallback to local verification below
      }

      if (!handled) {
        const localMatch = savedAccounts.find(
          (a) => a.seller.email.toLowerCase() === normalizedEmail
        );
        if (
          localMatch &&
          (await verifyClientPasswordHash(
            loginPassword,
            localMatch.clientVerifier || localMatch.passwordHash
          ))
        ) {
          const fallbackToken =
            localMatch.token || `tok-${crypto.randomUUID().replace(/-/g, '')}`;
          onAuthSuccess(
            fallbackToken,
            localMatch.seller,
            localMatch.store,
            localMatch.passwordHash,
            localMatch.clientVerifier
          );
          return;
        }
        setError('Email atau password tidak sesuai.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.trim() || !password || !storeName.trim() || !phone.trim() || !streetAddress.trim() || !kecamatan.trim()) {
      setError('Mohon lengkapi semua kolom wajib akun dan toko.');
      return;
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password dan ulangi password tidak sama.');
      return;
    }
    if ((paymentSupport === 'QRIS' || paymentSupport === 'Keduanya') && !qrisImage) {
      setError('Mohon unggah foto QRIS toko Anda karena memilih pembayaran QRIS.');
      return;
    }

    const storeAddrCheck = validateGorontaloAddress({
      kecamatan,
      address: `${streetAddress.trim()}${houseNumber.trim() ? ` No. ${houseNumber.trim()}` : ''}`,
      requireVillage: false,
    });
    if (!storeAddrCheck.valid) {
      setError(storeAddrCheck.reason || 'Alamat toko harus berada di wilayah Gorontalo.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const savedAccounts = getSavedAccounts();
    if (savedAccounts.some((a) => a.seller.email.toLowerCase() === normalizedEmail)) {
      setError('Email sudah terdaftar. Silakan masuk menggunakan email tersebut.');
      return;
    }

    setLoading(true);
    try {
      const clientVerifier = await createClientPasswordHash(password);

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName,
            email,
            password,
            confirmPassword,
            storeName,
            phone,
            altPhone,
            streetAddress,
            houseNumber,
            kecamatan,
            description,
            paymentSupport,
            qrisImage,
          }),
        });
        const data = await safeJson<{
          token?: string;
          seller?: SellerProfile;
          store?: Store;
          passwordHash?: string;
          error?: string;
        }>(res);
        if (res.ok && data?.token && data?.seller && data?.store) {
          onAuthSuccess(data.token, data.seller, data.store, data.passwordHash, clientVerifier);
          return;
        }
        if (res.status >= 400 && res.status < 500 && data?.error) {
          setError(data.error);
          return;
        }
      } catch {
        // Fallback to local durable registration if serverless API is temporarily unavailable
      }

      const sellerId = `seller-${crypto.randomUUID().slice(0, 8)}`;
      const storeId = `store-${crypto.randomUUID().slice(0, 8)}`;
      const now = Date.now();
      const coords = getStoreCoordinates({
        id: storeId,
        name: storeName.trim(),
        kecamatan: storeAddrCheck.normalizedKecamatan,
      });

      const localStore: Store = {
        id: storeId,
        sellerId,
        name: storeName.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        streetAddress: streetAddress.trim(),
        houseNumber: houseNumber.trim() || undefined,
        kecamatan: storeAddrCheck.normalizedKecamatan,
        description: description.trim() || undefined,
        paymentSupport: paymentSupport || 'COD',
        qrisImage:
          qrisImage ||
          (paymentSupport !== 'COD'
            ? buildMerchantQrisSvgDataUrl(storeName.trim(), 'ID1026099999')
            : undefined),
        brandStyle: buildRealPhotoLogoStyle(storeName.trim(), savedAccounts.length + 50),
        lat: coords.lat,
        lng: coords.lng,
        rating: 5.0,
        reviewCount: 0,
        createdAt: now,
      };
      const localSeller: SellerProfile = {
        id: sellerId,
        fullName: fullName.trim(),
        email: normalizedEmail,
        storeId,
      };
      const localToken = `tok-${crypto.randomUUID().replace(/-/g, '')}`;
      onAuthSuccess(localToken, localSeller, localStore, clientVerifier, clientVerifier);
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'masuk') {
    return (
      <main className="mx-auto max-w-md px-4 pb-16 pt-12 sm:px-6">
        <div className="rounded-xl border border-[#E6DFCF] bg-white p-6 shadow-xs sm:p-8">
          <h1 className="font-display text-2xl font-bold text-[#261C12]">
            Masuk Penjual BeliTelur
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6B5846]">
            Kelola produk telur, pantau stok, dan terima pesanan pelanggan di Gorontalo.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#261C12]">
                Email Terdaftar *
              </label>
              <div className="relative mt-1.5">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7A68]"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="peternak@contoh.id"
                  className="w-full rounded-lg border border-[#DDD5C5] bg-white py-2.5 pl-9 pr-3 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-xs font-semibold text-[#261C12]">
                Password *
              </label>
              <div className="relative mt-1.5">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7A68]"
                  aria-hidden="true"
                />
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-lg border border-[#DDD5C5] bg-white py-2.5 pl-9 pr-3 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs font-semibold text-[#9B3B2B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#4E3620] px-4 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
            >
              {loading ? 'Memeriksa Akun...' : 'Masuk ke Dashboard Toko'}
            </button>
          </form>

          <div className="mt-6 border-t border-[#EFEAE0] pt-4 text-center text-sm text-[#6B5846]">
            Belum punya akun penjual di Gorontalo?{' '}
            <button
              type="button"
              onClick={() => {
                setError('');
                onSwitchMode('daftar');
              }}
              className="font-semibold text-[#4E3620] underline underline-offset-4 hover:text-[#261C12]"
            >
              Daftar sebagai Penjual
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6">
      <div className="rounded-xl border border-[#E6DFCF] bg-white p-6 shadow-xs sm:p-8">
        <h1 className="font-display text-3xl font-bold text-[#261C12]">
          Daftar sebagai Penjual Telur Gorontalo
        </h1>
        <p className="mt-1.5 text-sm text-[#6B5846]">
          Lengkapi data akun dan profil kandang/toko Anda di Desa Pilohayanga maupun Gorontalo untuk mulai berjualan di BeliTelur.
        </p>

        <form onSubmit={handleRegister} className="mt-8 space-y-8">
          {/* Section 1: Data Akun */}
          <section className="space-y-4">
            <h2 className="border-b border-[#EFEAE0] pb-2 font-display text-lg font-bold text-[#261C12]">
              01. Data Akun Penjual
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-semibold text-[#261C12]">
                  Nama Lengkap *
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Slamet Riyadi"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[#261C12]">
                  Email *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="toko@contoh.id"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-pass" className="block text-xs font-semibold text-[#261C12]">
                  Password *
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-pass2" className="block text-xs font-semibold text-[#261C12]">
                  Ulangi Password *
                </label>
                <input
                  id="reg-pass2"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang password"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Data Toko */}
          <section className="space-y-4">
            <h2 className="border-b border-[#EFEAE0] pb-2 font-display text-lg font-bold text-[#261C12]">
              02. Data Toko & Pembayaran
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="reg-store" className="block text-xs font-semibold text-[#261C12]">
                  Nama Toko Telur *
                </label>
                <input
                  id="reg-store"
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Contoh: Kandang Ayam Pilohayanga Jaya"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#261C12]">
                  Nomor Telepon *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-altphone" className="block text-xs font-semibold text-[#261C12]">
                  Telepon Lain (Opsional)
                </label>
                <input
                  id="reg-altphone"
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="0857xxxxxxxx"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-street" className="block text-xs font-semibold text-[#261C12]">
                  Nama Jalan *
                </label>
                <input
                  id="reg-street"
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Dusun I Desa Pilohayanga / Jl. Trans Sulawesi"
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-no" className="block text-xs font-semibold text-[#261C12]">
                    Nomor (Opsional)
                  </label>
                  <input
                    id="reg-no"
                    type="text"
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    placeholder="24 (Opsional)"
                    className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="reg-kec" className="block text-xs font-semibold text-[#261C12]">
                    Kecamatan (Gorontalo) *
                  </label>
                  <select
                    id="reg-kec"
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-2.5 py-2.5 text-sm text-[#261C12] focus:border-[#4E3620] focus:outline-none"
                  >
                    {GORONTALO_DISTRICT_NAMES.map((kec) => (
                      <option key={kec} value={kec}>
                        {kec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="reg-desc" className="block text-xs font-semibold text-[#261C12]">
                  Deskripsi Toko (Opsional)
                </label>
                <textarea
                  id="reg-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan keunggulan kandang atau jenis telur unggulan Anda..."
                  className="mt-1.5 w-full rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold text-[#261C12]">
                  Metode Pembayaran yang Diterima *
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2.5">
                  {(['COD', 'QRIS', 'Keduanya'] as PaymentSupport[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPaymentSupport(opt)}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors duration-150 ${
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
                <div className="sm:col-span-2 rounded-xl border border-[#E6DFCF] bg-[#FAF8F3] p-4">
                  <label
                    htmlFor="reg-qris-upload"
                    className="block text-xs font-semibold text-[#261C12]"
                  >
                    Unggah Foto QRIS Toko *
                  </label>
                  <p className="mt-0.5 text-xs text-[#6B5846]">
                    Foto QRIS ini akan ditampilkan kepada pembeli saat membayar via QRIS.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <label
                      htmlFor="reg-qris-upload"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DDD5C5] bg-white px-4 py-2 text-xs font-semibold text-[#261C12] transition-colors duration-150 hover:bg-[#F3EEE3]"
                    >
                      <Upload size={14} aria-hidden="true" />
                      Pilih Foto QRIS
                      <input
                        id="reg-qris-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleQrisFileChange}
                        className="sr-only"
                      />
                    </label>
                    {qrisImage && (
                      <img
                        src={qrisImage}
                        alt="Pratinjau QRIS Toko"
                        className="h-20 w-20 rounded-lg border border-[#E6DFCF] bg-white object-contain p-1"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {error && (
            <p className="rounded-lg bg-[#FCE8E6] px-4 py-2.5 text-xs font-semibold text-[#9B3B2B]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#4E3620] px-5 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B2918]"
          >
            {loading ? 'Mendaftarkan Toko...' : 'Daftar & Buka Toko Sekarang'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#EFEAE0] pt-4 text-center text-sm text-[#6B5846]">
          Sudah terdaftar sebagai penjual?{' '}
          <button
            type="button"
            onClick={() => {
              setError('');
              onSwitchMode('masuk');
            }}
            className="font-semibold text-[#4E3620] underline underline-offset-4 hover:text-[#261C12]"
          >
            Masuk di sini
          </button>
        </div>
      </div>
    </main>
  );
}
