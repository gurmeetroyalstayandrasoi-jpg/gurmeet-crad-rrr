import {
  BusinessProfile,
  CardTheme,
  Customer,
  LoyaltyCardConfig,
  MenuItem,
  Offer,
  Transaction,
  VipTierRule,
} from '../types';

export const CARD_THEMES: Record<
  CardTheme,
  { label: string; surfaceClass: string; accentText: string; badgeBg: string; dotColor: string }
> = {
  'royal-gold': {
    label: 'Royal Black & Gold',
    surfaceClass: 'theme-royal-gold',
    accentText: 'text-[#F5D061]',
    badgeBg: 'bg-[#211B0F]/90 border-[#D4AF37]/50 text-[#F5D061]',
    dotColor: '#D4AF37',
  },
  'emerald-luxury': {
    label: 'Emerald Luxury',
    surfaceClass: 'theme-emerald-luxury',
    accentText: 'text-emerald-300',
    badgeBg: 'bg-emerald-950/90 border-emerald-400/45 text-emerald-200',
    dotColor: '#34D399',
  },
  'midnight-blue': {
    label: 'Midnight Blue',
    surfaceClass: 'theme-midnight-blue',
    accentText: 'text-sky-300',
    badgeBg: 'bg-sky-950/90 border-sky-400/45 text-sky-200',
    dotColor: '#60A5FA',
  },
  'crimson-velvet': {
    label: 'Crimson Velvet',
    surfaceClass: 'theme-crimson-velvet',
    accentText: 'text-rose-300',
    badgeBg: 'bg-rose-950/90 border-rose-400/45 text-rose-200',
    dotColor: '#FB7185',
  },
};

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  businessName: 'Gurmeet Royal Stay & Rasoi',
  tagline: 'Royal Hospitality & Pure Veg Dining',
  location: 'Railon Road, Near Bijendra Hospital, Ropar, Punjab',
  primaryPhone: '6239490358',
  secondaryPhone: '9872028352',
  isOpen: true,
  wifiSsid: 'Gurmeet_Royal_Guest',
  wifiPassword: 'RoyalStay@2026',
  googleReviewUrl:
    'https://www.google.com/search?q=Gurmeet+Royal+Stay+%26+Rasoi+Railon+Road+Ropar+reviews',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Gurmeet+Royal+Stay+%26+Rasoi+Railon+Road+Near+Bijendra+Hospital+Ropar+Punjab',
  staffPin: '1234',
  updatedAt: '2026-12-16T10:00:00.000Z',
};

export const DEFAULT_VIP_TIERS: VipTierRule[] = [
  { name: 'Silver Member', minVisits: 0, minSpend: 0, discountPercent: 5 },
  { name: 'Gold Member', minVisits: 5, minSpend: 5000, discountPercent: 10 },
  { name: 'Royal Platinum', minVisits: 12, minSpend: 15000, discountPercent: 15 },
];

export const DEFAULT_CARDS: LoyaltyCardConfig[] = [
  {
    id: 'card_royal_paneer_stamps',
    type: 'stamp',
    title: 'Royal Paneer Stamp Club',
    subtitle: 'Signature Dining Stamp Pass',
    rewardDescription: 'Buy 9 Paneer Meals, Get 10th Free',
    terms: 'Collect 1 stamp per dining bill of ₹250+. Show your QR code at billing. Valid for dine-in & takeaway.',
    theme: 'royal-gold',
    active: true,
    totalStamps: 10,
    stampIcon: 'Crown',
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'card_gurmeet_dining_points',
    type: 'points',
    title: 'Gurmeet Dining Points',
    subtitle: 'Earn 10 Points per ₹100 Spent',
    rewardDescription: 'Redeem points for complimentary chai, paneer dishes & family thalis.',
    terms: 'Earn 10 points per ₹100 spent across Rasoi Dining & Room Stay bookings.',
    theme: 'emerald-luxury',
    active: true,
    pointsPerUnit: 10,
    spendUnit: 100,
    catalogItems: [
      { id: 'cat_chai', title: 'Kulhad Chai & Paneer Pakora', pointsCost: 150 },
      { id: 'cat_paneer', title: 'Complimentary Shahi Paneer', pointsCost: 400 },
      { id: 'cat_thali', title: 'Gurmeet Royal Family Thali', pointsCost: 700 },
    ],
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'card_welcome_coupon',
    type: 'coupon',
    title: 'First Visit 15% Welcome Coupon',
    subtitle: 'New Member Exclusive Voucher',
    rewardDescription: 'Flat 15% Off on Your First Rasoi Dining or Room Stay Bill',
    terms: 'Valid once per registered mobile number. Present 6-digit code to counter staff before billing.',
    theme: 'midnight-blue',
    active: true,
    couponBenefit: '15% Off Total Bill',
    expiryDate: '2026-12-31',
    singleUse: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
];

export const DEFAULT_OFFERS: Offer[] = [
  {
    id: 'offer_paneer_club',
    title: 'Royal Paneer Stamp Club: Buy 9 Paneer Meals, Get the 10th Free!',
    subtitle:
      'Open your Digital Loyalty Wallet before paying at the counter to collect stamps & earn 10 points per ₹100 spent.',
    badge: 'Featured Offer',
    active: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'offer_stay_direct',
    title: 'Deluxe AC Room Stay & Pure Veg Dinner Combo — Save 10% on Direct Counter Booking',
    subtitle:
      'Located at Railon Road, Near Bijendra Hospital, Ropar. Call 6239490358 for instant room availability.',
    badge: 'Royal Stay Deal',
    active: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
];

export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    id: 'menu_shahi_paneer',
    name: 'Royal Shahi Paneer',
    category: 'Paneer Specials',
    price: 260,
    description: 'Soft cottage cheese simmered in rich saffron-cashew & velvety makhani gravy.',
    isBestseller: true,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_kadai_paneer',
    name: 'Kadai Paneer Tadka',
    category: 'Paneer Specials',
    price: 250,
    description: 'Wok-tossed paneer cubes with roasted capsicum and freshly pounded coriander seeds.',
    isBestseller: true,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_paneer_butter_masala',
    name: 'Paneer Butter Masala',
    category: 'Paneer Specials',
    price: 270,
    description: 'Creamy spiced tomato gravy finished with white butter and roasted kasuri methi.',
    isBestseller: false,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_paneer_tikka',
    name: 'Tandoori Paneer Tikka (8 pcs)',
    category: 'Starters',
    price: 240,
    description: 'Charcoal-grilled cottage cheese marinated in spiced hung curd, served with mint chutney.',
    isBestseller: true,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_chilli_paneer',
    name: 'Crispy Chilli Paneer Dry',
    category: 'Starters',
    price: 230,
    description: 'Indo-Chinese wok-tossed paneer with spring onion, garlic, and crisp bell peppers.',
    isBestseller: false,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_dal_makhani',
    name: 'Royal Dal Makhani',
    category: 'Main Course',
    price: 220,
    description: 'Slow-cooked black urad lentils simmered overnight with butter and fresh cream.',
    isBestseller: true,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_mix_veg',
    name: 'Seasonal Mix Veg Handi',
    category: 'Main Course',
    price: 195,
    description: 'Garden vegetables tossed in aromatic Punjabi bhuna masala.',
    isBestseller: false,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_butter_naan',
    name: 'Tandoori Butter Naan',
    category: 'Breads & Rice',
    price: 50,
    description: 'Crisp clay-oven flatbread brushed generously with fresh Desi butter.',
    isBestseller: true,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_garlic_naan',
    name: 'Roasted Garlic Naan',
    category: 'Breads & Rice',
    price: 65,
    description: 'Hand-stretched naan topped with roasted garlic and chopped coriander.',
    isBestseller: false,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_jeera_rice',
    name: 'Basmati Jeera Pulao',
    category: 'Breads & Rice',
    price: 140,
    description: 'Fragrant long-grain basmati rice tempered with cumin and whole spices.',
    isBestseller: false,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_royal_thali',
    name: 'Gurmeet Royal Paneer Thali',
    category: 'Beverages & Combos',
    price: 299,
    description: 'Shahi Paneer, Dal Makhani, Mix Veg, 2 Butter Naan, Jeera Rice, Raita & Gulab Jamun.',
    isBestseller: true,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'menu_masala_chai',
    name: 'Special Kulhad Masala Chai',
    category: 'Beverages & Combos',
    price: 40,
    description: 'Freshly brewed cardamom & ginger tea served piping hot.',
    isBestseller: false,
    available: true,
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
];

export const DEFAULT_DEMO_CUSTOMERS: Customer[] = [
  {
    id: '9876543210',
    memberId: 'GR-8492',
    name: 'Simranjeet Kaur',
    mobile: '9876543210',
    totalVisits: 7,
    totalSpend: 5400,
    totalRewardsRedeemed: 0,
    cardProgress: {
      card_royal_paneer_stamps: { stamps: 7, points: 0, redeemedCount: 0, couponUsed: false },
      card_gurmeet_dining_points: { stamps: 0, points: 320, redeemedCount: 0, couponUsed: false },
      card_welcome_coupon: { stamps: 0, points: 0, redeemedCount: 0, couponUsed: false },
    },
    pendingRedemptions: {},
    createdAt: '2026-12-01T12:30:00.000Z',
    updatedAt: '2026-12-15T19:15:00.000Z',
  },
  {
    id: '9814012345',
    memberId: 'GR-2345',
    name: 'Harpreet Singh',
    mobile: '9814012345',
    totalVisits: 12,
    totalSpend: 12800,
    totalRewardsRedeemed: 1,
    cardProgress: {
      card_royal_paneer_stamps: { stamps: 10, points: 0, redeemedCount: 1, couponUsed: false },
      card_gurmeet_dining_points: { stamps: 0, points: 650, redeemedCount: 0, couponUsed: false },
      card_welcome_coupon: { stamps: 0, points: 0, redeemedCount: 1, couponUsed: true },
    },
    pendingRedemptions: {},
    createdAt: '2026-11-20T14:00:00.000Z',
    updatedAt: '2026-12-16T10:30:00.000Z',
  },
];

export const DEFAULT_DEMO_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx_demo_1',
    customerId: '9814012345',
    customerName: 'Harpreet Singh',
    memberId: 'GR-2345',
    cardId: 'card_royal_paneer_stamps',
    cardTitle: 'Royal Paneer Stamp Club',
    action: 'stamp_added',
    stampsDelta: 1,
    pointsDelta: 0,
    billAmount: 650,
    note: '10/10 stamps unlocked — Free Paneer Meal ready!',
    createdAt: '2026-12-16T10:30:00.000Z',
  },
  {
    id: 'tx_demo_2',
    customerId: '9876543210',
    customerName: 'Simranjeet Kaur',
    memberId: 'GR-8492',
    cardId: 'card_gurmeet_dining_points',
    cardTitle: 'Gurmeet Dining Points',
    action: 'points_added',
    stampsDelta: 0,
    pointsDelta: 120,
    billAmount: 1200,
    note: 'Family dinner — ₹1,200 bill',
    createdAt: '2026-12-15T19:15:00.000Z',
  },
  {
    id: 'tx_demo_3',
    customerId: '9876543210',
    customerName: 'Simranjeet Kaur',
    memberId: 'GR-8492',
    cardId: 'card_royal_paneer_stamps',
    cardTitle: 'Royal Paneer Stamp Club',
    action: 'stamp_added',
    stampsDelta: 1,
    pointsDelta: 0,
    billAmount: 550,
    note: '7/10 stamps collected',
    createdAt: '2026-12-14T20:05:00.000Z',
  },
];

// Utility Helpers
export function sanitizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function isValidMobile(mobile: string): boolean {
  return /^\d{10}$/.test(mobile);
}

export function formatMobile(mobile: string): string {
  const clean = sanitizeMobile(mobile);
  if (clean.length !== 10) return mobile;
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function generateMemberId(mobile10: string): string {
  const clean = sanitizeMobile(mobile10);
  return `GR-${clean.slice(-4)}`;
}

export function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function resolveCustomerVipTier(customer: Customer, card?: LoyaltyCardConfig): VipTierRule {
  const tiers = (card?.tiers && card.tiers.length > 0 ? card.tiers : DEFAULT_VIP_TIERS).slice();
  tiers.sort((a, b) => b.minSpend - a.minSpend || b.minVisits - a.minVisits);

  for (const t of tiers) {
    if (customer.totalVisits >= t.minVisits || customer.totalSpend >= t.minSpend) {
      return t;
    }
  }
  return tiers[tiers.length - 1] || DEFAULT_VIP_TIERS[0];
}

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value || 0);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildWhatsAppOrderUrl(primaryPhone: string, message: string): string {
  const clean = sanitizeMobile(primaryPhone) || '6239490358';
  return `https://wa.me/91${clean}?text=${encodeURIComponent(message)}`;
}

export function exportCustomersCsv(customers: Customer[]): string {
  const header = ['Member ID', 'Name', 'Mobile', 'Total Visits', 'Total Spend (INR)', 'Rewards Redeemed', 'Joined'];
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = customers.map((c) =>
    [c.memberId, c.name, c.mobile, c.totalVisits, c.totalSpend, c.totalRewardsRedeemed, c.createdAt]
      .map(escape)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
