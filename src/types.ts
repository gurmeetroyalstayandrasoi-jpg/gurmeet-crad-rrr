export type CardType = 'stamp' | 'points' | 'vip' | 'coupon';

export type CardTheme = 'royal-gold' | 'emerald-luxury' | 'midnight-blue' | 'crimson-velvet';

export type StampIconName = 'Crown' | 'Star' | 'Utensils' | 'Coffee' | 'Flame';

export type AppRole = 'customer' | 'staff' | 'admin';

export type CustomerScreen = 'wallet' | 'hub';

export type ConnectionMode = 'cloud' | 'local' | 'connecting';

export type MenuCategory =
  | 'Paneer Specials'
  | 'Starters'
  | 'Main Course'
  | 'Breads & Rice'
  | 'Beverages & Combos';

export interface PointsCatalogItem {
  id: string;
  title: string;
  pointsCost: number;
}

export interface VipTierRule {
  name: string;
  minVisits: number;
  minSpend: number;
  discountPercent: number;
}

export interface LoyaltyCardConfig {
  id: string;
  type: CardType;
  title: string;
  subtitle: string;
  rewardDescription: string;
  terms: string;
  theme: CardTheme;
  active: boolean;
  // Stamp card config
  totalStamps?: number;
  stampIcon?: StampIconName;
  // Points card config
  pointsPerUnit?: number;
  spendUnit?: number;
  catalogItems?: PointsCatalogItem[];
  // VIP / Tier card config
  tiers?: VipTierRule[];
  // Coupon card config
  couponBenefit?: string;
  expiryDate?: string;
  singleUse?: boolean;
  updatedAt: string;
}

export interface CustomerCardProgress {
  stamps: number;
  points: number;
  redeemedCount: number;
  couponUsed: boolean;
}

export interface PendingRedemption {
  code: string;
  cardId: string;
  rewardLabel: string;
  pointsCost?: number;
  createdAt: string;
}

export interface Customer {
  id: string; // 10-digit mobile number
  memberId: string; // e.g. GR-8492
  name: string;
  mobile: string; // 10-digit mobile number
  totalVisits: number;
  totalSpend: number;
  totalRewardsRedeemed: number;
  cardProgress: Record<string, CustomerCardProgress>;
  pendingRedemptions: Record<string, PendingRedemption>;
  createdAt: string;
  updatedAt: string;
}

export type TransactionAction =
  | 'stamp_added'
  | 'points_added'
  | 'reward_redeemed'
  | 'coupon_redeemed';

export interface Transaction {
  id: string;
  customerId: string;
  customerName: string;
  memberId: string;
  cardId: string;
  cardTitle: string;
  action: TransactionAction;
  stampsDelta: number;
  pointsDelta: number;
  billAmount: number;
  note?: string;
  createdAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description?: string;
  isBestseller: boolean;
  available: boolean;
  updatedAt: string;
}

export interface Offer {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  active: boolean;
  updatedAt: string;
}

export interface BusinessProfile {
  businessName: string;
  tagline: string;
  location: string;
  primaryPhone: string;
  secondaryPhone: string;
  isOpen: boolean;
  wifiSsid: string;
  wifiPassword: string;
  googleReviewUrl: string;
  googleMapsUrl: string;
  staffPin: string;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
