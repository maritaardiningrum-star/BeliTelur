export type EggType =
  | 'Ayam Ras'
  | 'Ayam Kampung'
  | 'Telur Bebek'
  | 'Telur Asin'
  | 'Telur Puyuh'
  | 'Telur Omega-3'
  | 'Telur Ayam Arab';

export type EggUnit = 'butir' | 'kg' | 'rak' | 'peti';

export type PaymentSupport = 'COD' | 'QRIS' | 'Keduanya';

export type PaymentMethod = 'COD' | 'QRIS';

export type OrderStatus =
  | 'Menunggu Pembayaran'
  | 'Menunggu Konfirmasi'
  | 'Dikemas'
  | 'Dalam Pengiriman'
  | 'Tiba di Tujuan'
  | 'Dibatalkan';

export type BrandEmblem = 'egg' | 'barn' | 'leaf' | 'sun' | 'basket' | 'crest';

export type BrandMotif =
  | 'rooster'
  | 'hen'
  | 'nest'
  | 'egg_sun'
  | 'barn'
  | 'duck'
  | 'quail'
  | 'omega_yolk'
  | 'wheat_egg'
  | 'bamboo_basket'
  | 'mountain_lawu'
  | 'crate'
  | 'sunrise_coop'
  | 'feather_crest'
  | 'rice_terrace'
  | 'clover_egg'
  | 'market_awning'
  | 'scale_balance';

export type BrandFrame =
  | 'circle'
  | 'shield'
  | 'hexagon'
  | 'rounded'
  | 'stamp'
  | 'arch'
  | 'oval'
  | 'crest_box';

export type LogoFrameShape = 'circle' | 'rounded' | 'squircle' | 'oval';

export interface StoreBrandStyle {
  monogram: string;
  emblem: BrandEmblem;
  motif?: BrandMotif;
  frame?: BrandFrame;
  bgColor: string;
  fgColor: string;
  accentColor: string;
  detailColor?: string;
  logoImageUrl?: string;
  logoCropPosition?: string;
  logoScale?: number;
  logoFilter?: string;
  logoShape?: LogoFrameShape;
  logoRingColor?: string;
}

export interface Store {
  id: string;
  sellerId: string;
  name: string;
  phone: string;
  altPhone?: string;
  streetAddress: string;
  houseNumber?: string;
  kecamatan: string;
  deliveryAreas?: string[];
  description?: string;
  paymentSupport: PaymentSupport;
  qrisImage?: string;
  brandStyle: StoreBrandStyle;
  lat?: number;
  lng?: number;
  geocodedAddressKey?: string;
  rating: number;
  reviewCount: number;
  createdAt: number;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  eggType: EggType;
  unit: EggUnit;
  price: number;
  stock: number;
  minOrderQty?: number;
  eggsPerUnit?: number;
  description?: string;
  imageUrl: string;
  createdAt: number;
}

export interface Review {
  id: string;
  productId: string;
  storeId: string;
  orderId: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface DeliveryNotification {
  id: string;
  timestamp: number;
  status: OrderStatus;
  message: string;
}

export interface Order {
  id: string;
  productId: string;
  storeId: string;
  productName: string;
  storeName: string;
  storeKecamatan: string;
  eggType: EggType;
  unit: EggUnit;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  shippingCost: number;
  totalPrice: number;
  distanceKm: number;
  estimatedMinutes: number;
  buyerName: string;
  buyerPhone: string;
  buyerAddress: string;
  buyerVillage?: string;
  buyerKecamatan: string;
  buyerLat?: number;
  buyerLng?: number;
  addressVerified?: boolean;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  qrisExpiresAt?: number;
  qrisImage?: string;
  createdAt: number;
  updatedAt: number;
  shippedAt?: number;
  deliveredAt?: number;
  notifications: DeliveryNotification[];
  hasReviewed?: boolean;
}

export interface ChatMessage {
  id: string;
  storeId: string;
  sender: 'buyer' | 'seller' | 'bot';
  text: string;
  buyerName?: string;
  productName?: string;
  timestamp: number;
}

export interface SellerProfile {
  id: string;
  fullName: string;
  email: string;
  storeId: string;
}

export type SortOption = 'terbaru' | 'termurah' | 'termahal' | 'terdekat';

export interface MarketplaceFilters {
  searchQuery: string;
  eggType: EggType | 'Semua';
  kecamatan: string;
  unit: EggUnit | 'Semua';
  sortBy: SortOption;
  userKecamatan: string;
}
