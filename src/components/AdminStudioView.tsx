import {
  Award,
  BarChart3,
  Check,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Gift,
  KeyRound,
  LayoutGrid,
  Lock,
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  CARD_THEMES,
  DEFAULT_VIP_TIERS,
  exportCustomersCsv,
  formatDateTime,
  formatINR,
  formatMobile,
  generateMemberId,
  isValidMobile,
  resolveCustomerVipTier,
  sanitizeMobile,
} from '../data/defaults';
import {
  BusinessProfile,
  CardTheme,
  CardType,
  Customer,
  CustomerCardProgress,
  LoyaltyCardConfig,
  MenuCategory,
  MenuItem,
  Offer,
  StampIconName,
  Transaction,
} from '../types';
import {
  updateAdminPassword,
  updateStaffPin,
  verifyAdminPassword,
} from '../utils/security';
import { CardVisual } from './CardVisual';
import { ConfirmModal } from './ConfirmModal';

type AdminTab = 'overview' | 'studio' | 'catalog' | 'customers' | 'settings';

interface AdminStudioViewProps {
  profile: BusinessProfile;
  cards: LoyaltyCardConfig[];
  customers: Customer[];
  transactions: Transaction[];
  menuItems: MenuItem[];
  offers: Offer[];
  onLockAdmin: () => void;
  onSaveProfile: (profile: BusinessProfile) => void;
  onSaveCard: (card: LoyaltyCardConfig) => void;
  onDeleteCard: (cardId: string) => void;
  onUpdateCustomer: (oldCustomerId: string, updated: Customer) => { ok: boolean; error?: string };
  onDeleteCustomer: (customerId: string) => void;
  onSaveMenuItem: (item: MenuItem) => void;
  onDeleteMenuItem: (itemId: string) => void;
  onSaveOffer: (offer: Offer) => void;
  onDeleteOffer: (offerId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const STAMP_ICONS: StampIconName[] = ['Crown', 'Star', 'Utensils', 'Coffee', 'Flame'];
const MENU_CATS: MenuCategory[] = [
  'Paneer Specials',
  'Starters',
  'Main Course',
  'Breads & Rice',
  'Beverages & Combos',
];

function makeNewCardTemplate(type: CardType): LoyaltyCardConfig {
  const now = new Date().toISOString();
  const id = `card_${Date.now()}`;
  if (type === 'stamp') {
    return {
      id,
      type: 'stamp',
      title: 'Royal Stay Stamp Card',
      subtitle: 'Collect Stamps & Unlock Free Rewards',
      rewardDescription: 'Collect 8 Stamps for a Complimentary Meal',
      terms: '1 stamp per visit on bills above ₹300.',
      theme: 'royal-gold',
      active: true,
      totalStamps: 8,
      stampIcon: 'Crown',
      updatedAt: now,
    };
  }
  if (type === 'points') {
    return {
      id,
      type: 'points',
      title: 'Royal Dining Points',
      subtitle: 'Earn 10 Points per ₹100 Spent',
      rewardDescription: 'Redeem points for dishes & room discounts',
      terms: 'Points remain active for returning guests.',
      theme: 'emerald-luxury',
      active: true,
      pointsPerUnit: 10,
      spendUnit: 100,
      catalogItems: [
        { id: `cat_${Date.now()}`, title: 'Complimentary Paneer Dish', pointsCost: 300 },
      ],
      updatedAt: now,
    };
  }
  if (type === 'vip') {
    return {
      id,
      type: 'vip',
      title: 'Royal Privilege VIP Club',
      subtitle: 'Automatic Lifetime Tier Upgrades',
      rewardDescription: 'Enjoy up to 15% permanent off every bill',
      terms: 'Tiers upgrade automatically with visits & lifetime spend.',
      theme: 'crimson-velvet',
      active: true,
      tiers: DEFAULT_VIP_TIERS.map((t) => ({ ...t })),
      updatedAt: now,
    };
  }
  return {
    id,
    type: 'coupon',
    title: 'Weekend Feast 20% Off',
    subtitle: 'Limited Time Digital Voucher',
    rewardDescription: 'Flat 20% off on Pure Veg Family Thalis',
    terms: 'Valid once per member. Show code at counter.',
    theme: 'midnight-blue',
    active: true,
    couponBenefit: '20% Off Family Dining',
    expiryDate: '2026-12-31',
    singleUse: true,
    updatedAt: now,
  };
}

export function AdminStudioView({
  profile,
  cards,
  customers,
  transactions,
  menuItems,
  offers,
  onLockAdmin,
  onSaveProfile,
  onSaveCard,
  onDeleteCard,
  onUpdateCustomer,
  onDeleteCustomer,
  onSaveMenuItem,
  onDeleteMenuItem,
  onSaveOffer,
  onDeleteOffer,
  onToast,
}: AdminStudioViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Card Studio Editor State
  const [editingCard, setEditingCard] = useState<LoyaltyCardConfig | null>(null);
  const [newCatalogTitle, setNewCatalogTitle] = useState('');
  const [newCatalogCost, setNewCatalogCost] = useState('250');

  // Menu & Offers State
  const [menuDraft, setMenuDraft] = useState<Partial<MenuItem>>({
    name: '',
    category: 'Paneer Specials',
    price: 250,
    description: '',
    isBestseller: false,
    available: true,
  });
  const [offerDraft, setOfferDraft] = useState<Partial<Offer>>({
    title: '',
    subtitle: '',
    badge: 'Special Offer',
    active: true,
  });

  // Customers CRM State
  const [crmSearch, setCrmSearch] = useState('');
  const [crmFilter, setCrmFilter] = useState<'all' | 'vip' | 'pending'>('all');
  const [inspectCustomer, setInspectCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<{
    originalId: string;
    name: string;
    mobile: string;
    totalVisits: number;
    totalSpend: number;
    cardProgress: Record<string, CustomerCardProgress>;
    error: string;
  } | null>(null);

  // Business Profile Settings Draft
  const [profileDraft, setProfileDraft] = useState<BusinessProfile>(profile);

  // Security Settings Draft
  const [currentAdminPw, setCurrentAdminPw] = useState('');
  const [newAdminPw, setNewAdminPw] = useState('');
  const [confirmAdminPw, setConfirmAdminPw] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');
  const [securitySaving, setSecuritySaving] = useState(false);

  // Confirm Deletion Modal
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const stats = useMemo(() => {
    const stampsIssued = transactions
      .filter((t) => t.stampsDelta > 0)
      .reduce((acc, t) => acc + t.stampsDelta, 0);
    const pointsIssued = transactions
      .filter((t) => t.pointsDelta > 0)
      .reduce((acc, t) => acc + t.pointsDelta, 0);
    const rewardsRedeemed = customers.reduce((acc, c) => acc + (c.totalRewardsRedeemed || 0), 0);
    const vipSorted = [...customers].sort((a, b) => b.totalSpend - a.totalSpend);
    return {
      totalMembers: customers.length,
      stampsIssued,
      pointsIssued,
      rewardsRedeemed,
      topVips: vipSorted.slice(0, 5),
    };
  }, [customers, transactions]);

  const filteredCustomers = useMemo(() => {
    const q = crmSearch.trim().toLowerCase();
    const vipCard = cards.find((c) => c.type === 'vip');
    return customers.filter((c) => {
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.memberId.toLowerCase().includes(q);
      if (!matchQuery) return false;
      if (crmFilter === 'pending') {
        return Object.keys(c.pendingRedemptions || {}).length > 0;
      }
      if (crmFilter === 'vip') {
        const tier = resolveCustomerVipTier(c, vipCard);
        return tier.discountPercent >= 10;
      }
      return true;
    });
  }, [cards, crmFilter, crmSearch, customers]);

  const handleDownloadCsv = () => {
    const csv = exportCustomersCsv(customers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gurmeet-royal-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast('success', 'Customer CRM CSV exported.');
  };

  const handleAdminPasswordUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentAdminPw.trim()) {
      onToast('error', 'Enter your current Admin password.');
      return;
    }
    if (newAdminPw.trim().length < 6) {
      onToast('error', 'New Admin password must be at least 6 characters.');
      return;
    }
    if (newAdminPw !== confirmAdminPw) {
      onToast('error', 'New password and confirmation do not match.');
      return;
    }

    setSecuritySaving(true);
    const verified = await verifyAdminPassword(currentAdminPw);
    if (!verified) {
      setSecuritySaving(false);
      onToast('error', 'Current Admin password is incorrect.');
      return;
    }

    try {
      await updateAdminPassword(newAdminPw);
      setCurrentAdminPw('');
      setNewAdminPw('');
      setConfirmAdminPw('');
      onToast('success', 'Admin master password updated successfully.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSecuritySaving(false);
    }
  };

  const handleStaffPinUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newStaffPin.trim())) {
      onToast('error', 'Staff Counter PIN must be exactly 4 digits.');
      return;
    }
    try {
      await updateStaffPin(newStaffPin);
      setNewStaffPin('');
      onToast('success', 'Staff Counter PIN updated successfully.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update PIN.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Admin Header */}
      <div className="royal-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1C180E] border border-[#D4AF37]/45 flex items-center justify-center text-[#F5D061]">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-royal text-lg sm:text-xl font-bold text-gold-gradient">
              Admin Studio &amp; CRM
            </h2>
            <p className="text-xs text-[#C5B358]/80">
              Manage loyalty cards, menu catalog, offers, customer records, and security credentials
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLockAdmin}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-[#D4AF37]/35 text-[#F5D061] hover:bg-[#1C180E] cursor-pointer whitespace-nowrap"
        >
          <Lock className="w-3.5 h-3.5" />
          Lock Admin
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'studio', label: 'Card Studio', icon: CreditCard },
            { id: 'catalog', label: 'Menu & Offers', icon: Utensils },
            { id: 'customers', label: 'Customers CRM', icon: Users },
            { id: 'settings', label: 'Settings & Security', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'settings') setProfileDraft(profile);
              }}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'royal-card text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="royal-card rounded-2xl p-5">
              <div className="text-xs text-[#C5B358]/80 font-medium">Total Members</div>
              <div className="mt-2 text-3xl font-bold text-[#F8F5EE] tabular-nums">
                {formatINR(stats.totalMembers)}
              </div>
              <div className="mt-1 text-[11px] text-[#C5B358]/60">Active loyalty wallets</div>
            </div>

            <div className="royal-card rounded-2xl p-5">
              <div className="text-xs text-[#C5B358]/80 font-medium">Stamps Issued</div>
              <div className="mt-2 text-3xl font-bold text-[#F5D061] tabular-nums">
                {formatINR(stats.stampsIssued)}
              </div>
              <div className="mt-1 text-[11px] text-[#C5B358]/60">Across all stamp passes</div>
            </div>

            <div className="royal-card rounded-2xl p-5">
              <div className="text-xs text-[#C5B358]/80 font-medium">Points Issued</div>
              <div className="mt-2 text-3xl font-bold text-emerald-300 tabular-nums">
                {formatINR(stats.pointsIssued)}
              </div>
              <div className="mt-1 text-[11px] text-[#C5B358]/60">Total dining &amp; stay pts</div>
            </div>

            <div className="royal-card rounded-2xl p-5">
              <div className="text-xs text-[#C5B358]/80 font-medium">Rewards Redeemed</div>
              <div className="mt-2 text-3xl font-bold text-sky-300 tabular-nums">
                {formatINR(stats.rewardsRedeemed)}
              </div>
              <div className="mt-1 text-[11px] text-[#C5B358]/60">Approved at counter</div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="royal-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#F8F5EE] inline-flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#F5D061]" />
                  Top VIP Guests
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('customers')}
                  className="text-xs font-semibold text-[#F5D061] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              <div className="space-y-2.5">
                {stats.topVips.map((c, idx) => {
                  const tier = resolveCustomerVipTier(
                    c,
                    cards.find((card) => card.type === 'vip')
                  );
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[#0D0D10] border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#1E190E] border border-[#D4AF37]/40 text-[#F5D061] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#F8F5EE] truncate">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-[#C5B358]/75 font-mono tabular-nums">
                            {c.memberId} · {tier.name} ({tier.discountPercent}% off)
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-[#F5D061] tabular-nums">
                          ₹{formatINR(c.totalSpend)}
                        </div>
                        <div className="text-[11px] text-[#C5B358]/70 tabular-nums">
                          {c.totalVisits} visits
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="royal-card rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-[#F8F5EE] inline-flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#F5D061]" />
                Recent Loyalty Activity
              </h3>
              <div className="divide-y divide-white/5">
                {transactions.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#F8F5EE] truncate">
                        {tx.customerName} · <span className="text-[#C5B358]">{tx.cardTitle}</span>
                      </div>
                      <div className="text-[11px] text-[#C5B358]/70 truncate">
                        {tx.note || tx.action.replace('_', ' ')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-[#F5D061] tabular-nums">
                        {tx.stampsDelta !== 0
                          ? `${tx.stampsDelta > 0 ? '+' : ''}${tx.stampsDelta} st`
                          : tx.pointsDelta !== 0
                            ? `${tx.pointsDelta > 0 ? '+' : ''}${tx.pointsDelta} pts`
                            : 'Redeemed'}
                      </div>
                      <div className="text-[10px] text-[#C5B358]/60 tabular-nums">
                        {formatDateTime(tx.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-CARD STUDIO */}
      {activeTab === 'studio' && (
        <div className="space-y-6">
          <div className="royal-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#F8F5EE]">
                Multi-Card Studio ({cards.length} Cards)
              </h3>
              <p className="text-xs text-[#C5B358]/80">
                Create and customize Stamp, Points, VIP Tier, and Promo Coupon cards with live preview.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { type: 'stamp', label: '+ Stamp Card' },
                  { type: 'points', label: '+ Points Card' },
                  { type: 'vip', label: '+ VIP Tier Card' },
                  { type: 'coupon', label: '+ Promo Coupon' },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.type}
                  type="button"
                  onClick={() => setEditingCard(makeNewCardTemplate(btn.type))}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1B170E] border border-[#D4AF37]/45 hover:border-[#F5D061] text-xs font-bold text-[#F5D061] cursor-pointer whitespace-nowrap"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {editingCard && (
            <div className="royal-card rounded-3xl p-5 sm:p-6 border-[#F5D061]/50 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#D4AF37]/20">
                <div>
                  <span className="text-xs text-[#F5D061] font-semibold">
                    Live Card Customizer
                  </span>
                  <h4 className="font-royal text-lg font-bold text-[#F8F5EE]">
                    {editingCard.title || 'New Loyalty Card'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#C5B358] hover:text-[#F8F5EE] hover:bg-white/5 cursor-pointer"
                  aria-label="Close editor"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid gap-6 lg:grid-cols-12 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#C5B358] mb-1">
                        Card Type
                      </label>
                      <select
                        value={editingCard.type}
                        onChange={(e) => {
                          const nextType = e.target.value as CardType;
                          const tpl = makeNewCardTemplate(nextType);
                          setEditingCard({
                            ...tpl,
                            id: editingCard.id,
                            title: editingCard.title,
                            subtitle: editingCard.subtitle,
                            theme: editingCard.theme,
                            active: editingCard.active,
                          });
                        }}
                        className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                      >
                        <option value="stamp">Stamp Card</option>
                        <option value="points">Points Card</option>
                        <option value="vip">VIP / Tier Card</option>
                        <option value="coupon">Promo / Coupon Card</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#C5B358] mb-1">
                        Card Theme
                      </label>
                      <select
                        value={editingCard.theme}
                        onChange={(e) =>
                          setEditingCard({ ...editingCard, theme: e.target.value as CardTheme })
                        }
                        className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                      >
                        {Object.entries(CARD_THEMES).map(([key, val]) => (
                          <option key={key} value={key}>
                            {val.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#C5B358] mb-1">
                        Card Title
                      </label>
                      <input
                        type="text"
                        value={editingCard.title}
                        onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value })}
                        className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#C5B358] mb-1">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={editingCard.subtitle}
                        onChange={(e) =>
                          setEditingCard({ ...editingCard, subtitle: e.target.value })
                        }
                        className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#C5B358] mb-1">
                      Reward Description
                    </label>
                    <input
                      type="text"
                      value={editingCard.rewardDescription}
                      onChange={(e) =>
                        setEditingCard({ ...editingCard, rewardDescription: e.target.value })
                      }
                      className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  {editingCard.type === 'stamp' && (
                    <div className="grid sm:grid-cols-2 gap-3.5 rounded-2xl bg-[#0D0D10] border border-[#D4AF37]/20 p-4">
                      <div>
                        <label className="block text-xs font-medium text-[#C5B358] mb-1">
                          Total Stamps Required (5–15)
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={20}
                          value={editingCard.totalStamps || 10}
                          onChange={(e) =>
                            setEditingCard({
                              ...editingCard,
                              totalStamps: Math.min(20, Math.max(2, Number(e.target.value) || 10)),
                            })
                          }
                          className="royal-input w-full rounded-xl px-3.5 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#C5B358] mb-1">
                          Stamp Icon
                        </label>
                        <select
                          value={editingCard.stampIcon || 'Crown'}
                          onChange={(e) =>
                            setEditingCard({
                              ...editingCard,
                              stampIcon: e.target.value as StampIconName,
                            })
                          }
                          className="royal-input w-full rounded-xl px-3.5 py-2 text-sm min-h-[42px]"
                        >
                          {STAMP_ICONS.map((icon) => (
                            <option key={icon} value={icon}>
                              {icon}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {editingCard.type === 'points' && (
                    <div className="space-y-3 rounded-2xl bg-[#0D0D10] border border-[#D4AF37]/20 p-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#C5B358] mb-1">
                            Points Earned
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={editingCard.pointsPerUnit || 10}
                            onChange={(e) =>
                              setEditingCard({
                                ...editingCard,
                                pointsPerUnit: Math.max(1, Number(e.target.value) || 10),
                              })
                            }
                            className="royal-input w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#C5B358] mb-1">
                            Per Spend (₹)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={editingCard.spendUnit || 100}
                            onChange={(e) =>
                              setEditingCard({
                                ...editingCard,
                                spendUnit: Math.max(1, Number(e.target.value) || 100),
                              })
                            }
                            className="royal-input w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#C5B358]">Reward Catalog Items</div>
                        {(editingCard.catalogItems || []).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs"
                          >
                            <span>
                              {item.title} ({item.pointsCost} pts)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCard({
                                  ...editingCard,
                                  catalogItems: (editingCard.catalogItems || []).filter(
                                    (i) => i.id !== item.id
                                  ),
                                })
                              }
                              className="text-red-400 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newCatalogTitle}
                            onChange={(e) => setNewCatalogTitle(e.target.value)}
                            placeholder="Reward Item Title"
                            className="royal-input flex-1 rounded-lg px-3 py-2 text-xs"
                          />
                          <input
                            type="number"
                            value={newCatalogCost}
                            onChange={(e) => setNewCatalogCost(e.target.value)}
                            placeholder="Pts"
                            className="royal-input w-20 rounded-lg px-2.5 py-2 text-xs font-mono tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newCatalogTitle.trim()) return;
                              setEditingCard({
                                ...editingCard,
                                catalogItems: [
                                  ...(editingCard.catalogItems || []),
                                  {
                                    id: `cat_${Date.now()}`,
                                    title: newCatalogTitle.trim(),
                                    pointsCost: Math.max(10, Number(newCatalogCost) || 100),
                                  },
                                ],
                              });
                              setNewCatalogTitle('');
                            }}
                            className="px-3 py-2 rounded-lg bg-[#1C180E] border border-[#D4AF37]/40 text-xs font-bold text-[#F5D061] cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {editingCard.type === 'vip' && (
                    <div className="space-y-2.5 rounded-2xl bg-[#0D0D10] border border-[#D4AF37]/20 p-4">
                      <div className="text-xs font-semibold text-[#C5B358]">
                        Automatic VIP Tier Rules
                      </div>
                      {(editingCard.tiers || []).map((tier, idx) => (
                        <div key={idx} className="grid grid-cols-4 gap-2 text-xs">
                          <input
                            type="text"
                            value={tier.name}
                            onChange={(e) => {
                              const next = [...(editingCard.tiers || [])];
                              next[idx] = { ...tier, name: e.target.value };
                              setEditingCard({ ...editingCard, tiers: next });
                            }}
                            placeholder="Tier Name"
                            className="royal-input rounded-lg px-2.5 py-2"
                          />
                          <input
                            type="number"
                            value={tier.minVisits}
                            onChange={(e) => {
                              const next = [...(editingCard.tiers || [])];
                              next[idx] = { ...tier, minVisits: Number(e.target.value) || 0 };
                              setEditingCard({ ...editingCard, tiers: next });
                            }}
                            placeholder="Min Visits"
                            className="royal-input rounded-lg px-2.5 py-2 font-mono"
                          />
                          <input
                            type="number"
                            value={tier.minSpend}
                            onChange={(e) => {
                              const next = [...(editingCard.tiers || [])];
                              next[idx] = { ...tier, minSpend: Number(e.target.value) || 0 };
                              setEditingCard({ ...editingCard, tiers: next });
                            }}
                            placeholder="Min ₹"
                            className="royal-input rounded-lg px-2.5 py-2 font-mono"
                          />
                          <input
                            type="number"
                            value={tier.discountPercent}
                            onChange={(e) => {
                              const next = [...(editingCard.tiers || [])];
                              next[idx] = { ...tier, discountPercent: Number(e.target.value) || 0 };
                              setEditingCard({ ...editingCard, tiers: next });
                            }}
                            placeholder="% Off"
                            className="royal-input rounded-lg px-2.5 py-2 font-mono"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {editingCard.type === 'coupon' && (
                    <div className="grid sm:grid-cols-2 gap-3 rounded-2xl bg-[#0D0D10] border border-[#D4AF37]/20 p-4">
                      <div>
                        <label className="block text-xs font-medium text-[#C5B358] mb-1">
                          Coupon Benefit Headline
                        </label>
                        <input
                          type="text"
                          value={editingCard.couponBenefit || ''}
                          onChange={(e) =>
                            setEditingCard({ ...editingCard, couponBenefit: e.target.value })
                          }
                          className="royal-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#C5B358] mb-1">
                          Expiry Date
                        </label>
                        <input
                          type="date"
                          value={editingCard.expiryDate || '2026-12-31'}
                          onChange={(e) =>
                            setEditingCard({ ...editingCard, expiryDate: e.target.value })
                          }
                          className="royal-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <label className="sm:col-span-2 flex items-center gap-2 text-xs text-[#F8F5EE] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingCard.singleUse)}
                          onChange={(e) =>
                            setEditingCard({ ...editingCard, singleUse: e.target.checked })
                          }
                          className="accent-[#D4AF37]"
                        />
                        Single-use voucher per customer
                      </label>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#C5B358] mb-1">
                      Terms &amp; Conditions
                    </label>
                    <textarea
                      rows={2}
                      value={editingCard.terms}
                      onChange={(e) => setEditingCard({ ...editingCard, terms: e.target.value })}
                      className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#F8F5EE] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingCard.active}
                        onChange={(e) =>
                          setEditingCard({ ...editingCard, active: e.target.checked })
                        }
                        className="accent-[#D4AF37]"
                      />
                      Active in Customer Digital Wallet
                    </label>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingCard(null)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF37]/30 text-xs font-semibold text-[#C5B358] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingCard.title.trim()) {
                            onToast('error', 'Card Title is required.');
                            return;
                          }
                          onSaveCard({ ...editingCard, updatedAt: new Date().toISOString() });
                          setEditingCard(null);
                        }}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-gold-gradient text-[#09090B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Save Card
                      </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2.5 lg:sticky lg:top-6">
                  <div className="text-xs font-semibold text-[#C5B358]">
                    Live Card Preview
                  </div>
                  <CardVisual
                    card={editingCard}
                    businessName={profile.businessName}
                    previewMode
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const theme = CARD_THEMES[card.theme] || CARD_THEMES['royal-gold'];
              return (
                <div
                  key={card.id}
                  className="royal-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[11px] font-semibold uppercase ${theme.accentText}`}>
                        {card.type} card
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCard({
                            ...card,
                            active: !card.active,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          card.active
                            ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                            : 'bg-white/5 border border-white/15 text-[#C5B358]/60'
                        }`}
                      >
                        {card.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                    <h4 className="font-royal text-base font-bold text-[#F8F5EE]">{card.title}</h4>
                    <p className="text-xs text-[#C5B358]/80">{card.subtitle}</p>
                    <p className="text-xs text-[#F8F5EE]/70 line-clamp-2">
                      {card.rewardDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCard({ ...card })}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#1C180E] border border-[#D4AF37]/40 text-xs font-semibold text-[#F5D061] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Customize
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCard({
                            ...card,
                            id: `card_${Date.now()}`,
                            title: `${card.title} (Copy)`,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-white/15 text-[#C5B358] hover:text-[#F8F5EE] cursor-pointer"
                        title="Duplicate Card"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            open: true,
                            title: 'Delete Loyalty Card',
                            message: `Remove "${card.title}" from the Card Studio?`,
                            onConfirm: () => {
                              onDeleteCard(card.id);
                              setConfirmState((s) => ({ ...s, open: false }));
                            },
                          })
                        }
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-red-500/30 text-red-400 hover:bg-red-950/40 cursor-pointer"
                        title="Delete Card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: MENU & OFFERS */}
      {activeTab === 'catalog' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="royal-card rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#F8F5EE] inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#F5D061]" />
              Deals &amp; Offers ({offers.length})
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!offerDraft.title?.trim()) return;
                onSaveOffer({
                  id: `offer_${Date.now()}`,
                  title: offerDraft.title.trim(),
                  subtitle: (offerDraft.subtitle || '').trim(),
                  badge: (offerDraft.badge || 'Offer').trim(),
                  active: true,
                  updatedAt: new Date().toISOString(),
                });
                setOfferDraft({ title: '', subtitle: '', badge: 'Special Offer', active: true });
              }}
              className="rounded-xl bg-[#0D0D10] border border-[#D4AF37]/25 p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[#F5D061]">Add New Deal</div>
              <input
                type="text"
                value={offerDraft.title || ''}
                onChange={(e) => setOfferDraft({ ...offerDraft, title: e.target.value })}
                placeholder="Offer Headline"
                className="royal-input w-full rounded-lg px-3 py-2 text-xs min-h-[40px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={offerDraft.badge || ''}
                  onChange={(e) => setOfferDraft({ ...offerDraft, badge: e.target.value })}
                  placeholder="Label"
                  className="royal-input rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={offerDraft.subtitle || ''}
                  onChange={(e) => setOfferDraft({ ...offerDraft, subtitle: e.target.value })}
                  placeholder="Short details"
                  className="royal-input rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-gold-gradient text-[#09090B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Publish Offer
              </button>
            </form>

            <div className="space-y-2.5">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl bg-[#0D0D10] border border-white/10 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F8F5EE]">{offer.title}</div>
                    <div className="text-[11px] text-[#C5B358]/75 mt-0.5">{offer.subtitle}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveOffer({
                          ...offer,
                          active: !offer.active,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        offer.active
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : 'bg-white/5 text-[#C5B358]/60'
                      }`}
                    >
                      {offer.active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOffer(offer.id)}
                      className="p-1.5 text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="royal-card rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#F8F5EE] inline-flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#F5D061]" />
              Pure Veg Digital Menu ({menuItems.length} Dishes)
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!menuDraft.name?.trim()) return;
                onSaveMenuItem({
                  id: `menu_${Date.now()}`,
                  name: menuDraft.name.trim(),
                  category: (menuDraft.category as MenuCategory) || 'Paneer Specials',
                  price: Math.max(0, Number(menuDraft.price) || 0),
                  description: (menuDraft.description || '').trim(),
                  isBestseller: Boolean(menuDraft.isBestseller),
                  available: true,
                  updatedAt: new Date().toISOString(),
                });
                setMenuDraft({
                  name: '',
                  category: 'Paneer Specials',
                  price: 250,
                  description: '',
                  isBestseller: false,
                  available: true,
                });
              }}
              className="rounded-xl bg-[#0D0D10] border border-[#D4AF37]/25 p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[#F5D061]">Add Menu Dish</div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={menuDraft.name || ''}
                  onChange={(e) => setMenuDraft({ ...menuDraft, name: e.target.value })}
                  placeholder="Dish Name"
                  className="royal-input col-span-2 rounded-lg px-3 py-2 text-xs min-h-[40px]"
                />
                <input
                  type="number"
                  min={0}
                  value={menuDraft.price ?? 250}
                  onChange={(e) =>
                    setMenuDraft({ ...menuDraft, price: Number(e.target.value) || 0 })
                  }
                  placeholder="Price ₹"
                  className="royal-input rounded-lg px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={menuDraft.category || 'Paneer Specials'}
                  onChange={(e) =>
                    setMenuDraft({ ...menuDraft, category: e.target.value as MenuCategory })
                  }
                  className="royal-input rounded-lg px-3 py-2 text-xs"
                >
                  {MENU_CATS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-xs text-[#F8F5EE] px-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(menuDraft.isBestseller)}
                    onChange={(e) =>
                      setMenuDraft({ ...menuDraft, isBestseller: e.target.checked })
                    }
                    className="accent-[#D4AF37]"
                  />
                  Mark Bestseller
                </label>
              </div>
              <input
                type="text"
                value={menuDraft.description || ''}
                onChange={(e) => setMenuDraft({ ...menuDraft, description: e.target.value })}
                placeholder="Short dish description..."
                className="royal-input w-full rounded-lg px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-gold-gradient text-[#09090B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Dish
              </button>
            </form>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#0D0D10] border border-white/10 p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#F8F5EE] truncate">{item.name}</div>
                    <div className="text-[11px] text-[#C5B358]/75">
                      {item.category} · ₹{formatINR(item.price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveMenuItem({
                          ...item,
                          available: !item.available,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        item.available
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : 'bg-white/5 text-[#C5B358]/60'
                      }`}
                    >
                      {item.available ? 'In Stock' : 'Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMenuItem(item.id)}
                      className="p-1.5 text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMERS CRM */}
      {activeTab === 'customers' && (
        <div className="royal-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-[#C5B358]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={crmSearch}
                  onChange={(e) => setCrmSearch(e.target.value)}
                  placeholder="Search name, mobile, GR-XXXX..."
                  className="royal-input w-full rounded-xl pl-9 pr-3.5 py-2 text-xs min-h-[42px]"
                />
              </div>

              {(
                [
                  { id: 'all', label: 'All Members' },
                  { id: 'vip', label: 'Gold / Platinum VIP' },
                  { id: 'pending', label: 'Pending Codes' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCrmFilter(f.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    crmFilter === f.id
                      ? 'bg-gold-gradient text-[#09090B]'
                      : 'bg-[#0D0D10] border border-[#D4AF37]/25 text-[#C5B358]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B170E] text-xs font-bold text-[#F5D061] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D4AF37]/20 text-[#C5B358]">
                  <th className="py-3 px-3 font-semibold">Member</th>
                  <th className="py-3 px-3 font-semibold">Mobile</th>
                  <th className="py-3 px-3 font-semibold">VIP Tier</th>
                  <th className="py-3 px-3 font-semibold text-right">Visits</th>
                  <th className="py-3 px-3 font-semibold text-right">Total Spend</th>
                  <th className="py-3 px-3 font-semibold text-right">Redeemed</th>
                  <th className="py-3 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-[#C5B358]/70">
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => {
                    const tier = resolveCustomerVipTier(
                      c,
                      cards.find((card) => card.type === 'vip')
                    );
                    return (
                      <tr key={c.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#F8F5EE]">{c.name}</div>
                          <div className="text-[11px] font-mono text-[#F5D061] tabular-nums">
                            {c.memberId}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[#C5B358]">
                          {formatMobile(c.mobile)}
                        </td>
                        <td className="py-3 px-3 text-[#F5D061] font-medium">{tier.name}</td>
                        <td className="py-3 px-3 text-right tabular-nums text-[#F8F5EE]">
                          {c.totalVisits}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums text-[#F8F5EE]">
                          ₹{formatINR(c.totalSpend)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-emerald-300">
                          {c.totalRewardsRedeemed}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectCustomer(c)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D4AF37]/30 text-[#C5B358] hover:text-[#F8F5EE] hover:bg-[#1C180E] cursor-pointer whitespace-nowrap"
                            >
                              History
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCustomer({
                                  originalId: c.id,
                                  name: c.name,
                                  mobile: c.mobile,
                                  totalVisits: c.totalVisits,
                                  totalSpend: c.totalSpend,
                                  cardProgress: structuredClone(c.cardProgress || {}),
                                  error: '',
                                })
                              }
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D4AF37]/40 bg-[#1B170E] text-[#F5D061] hover:border-[#F5D061] cursor-pointer whitespace-nowrap"
                              title={`Edit ${c.name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: `Delete ${c.name}?`,
                                  message:
                                    'Are you sure you want to permanently delete this customer and all their loyalty points/stamps?',
                                  onConfirm: () => {
                                    onDeleteCustomer(c.id);
                                    if (inspectCustomer?.id === c.id) {
                                      setInspectCustomer(null);
                                    }
                                    setConfirmState((s) => ({ ...s, open: false }));
                                  },
                                })
                              }
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-950/65 border border-red-500/45 text-red-300 hover:bg-red-600 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                              title={`Delete ${c.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: BUSINESS SETTINGS & SECURITY CREDENTIALS */}
      {activeTab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Business Profile & Wi-Fi */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveProfile({ ...profileDraft, updatedAt: new Date().toISOString() });
            }}
            className="lg:col-span-7 royal-card rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-[#F8F5EE]">
              Business Profile &amp; Guest Hub
            </h3>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  value={profileDraft.businessName}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, businessName: e.target.value })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">Tagline</label>
                <input
                  type="text"
                  value={profileDraft.tagline}
                  onChange={(e) => setProfileDraft({ ...profileDraft, tagline: e.target.value })}
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5B358] mb-1">Location</label>
              <input
                type="text"
                value={profileDraft.location}
                onChange={(e) => setProfileDraft({ ...profileDraft, location: e.target.value })}
                className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Primary WhatsApp Phone
                </label>
                <input
                  type="text"
                  value={profileDraft.primaryPhone}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, primaryPhone: e.target.value })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Secondary Phone
                </label>
                <input
                  type="text"
                  value={profileDraft.secondaryPhone}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, secondaryPhone: e.target.value })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Guest Wi-Fi Network (SSID)
                </label>
                <input
                  type="text"
                  value={profileDraft.wifiSsid}
                  onChange={(e) => setProfileDraft({ ...profileDraft, wifiSsid: e.target.value })}
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Guest Wi-Fi Password
                </label>
                <input
                  type="text"
                  value={profileDraft.wifiPassword}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, wifiPassword: e.target.value })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Google Review URL
                </label>
                <input
                  type="url"
                  value={profileDraft.googleReviewUrl}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, googleReviewUrl: e.target.value })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Google Maps Directions URL
                </label>
                <input
                  type="url"
                  value={profileDraft.googleMapsUrl}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, googleMapsUrl: e.target.value })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#F8F5EE] cursor-pointer">
              <input
                type="checkbox"
                checked={profileDraft.isOpen}
                onChange={(e) => setProfileDraft({ ...profileDraft, isOpen: e.target.checked })}
                className="accent-[#D4AF37]"
              />
              Show Business Status as Open Now on Menu &amp; Hub
            </label>

            <button
              type="submit"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm cursor-pointer"
            >
              Save Business Settings
            </button>
          </form>

          {/* Security Credentials Management */}
          <div className="lg:col-span-5 space-y-6">
            {/* Change Admin Password */}
            <form
              onSubmit={handleAdminPasswordUpdate}
              className="royal-card rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-[#F5D061]" />
                <h3 className="text-base font-bold text-[#F8F5EE]">
                  Change Admin Master Password
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Current Admin Password
                </label>
                <input
                  type="password"
                  value={currentAdminPw}
                  onChange={(e) => setCurrentAdminPw(e.target.value)}
                  placeholder="Enter current password"
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  New Admin Password
                </label>
                <input
                  type="password"
                  value={newAdminPw}
                  onChange={(e) => setNewAdminPw(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmAdminPw}
                  onChange={(e) => setConfirmAdminPw(e.target.value)}
                  placeholder="Re-enter new password"
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={securitySaving}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {securitySaving ? 'Updating...' : 'Update Admin Password'}
              </button>
            </form>

            {/* Change Staff Counter 4-Digit PIN */}
            <form
              onSubmit={handleStaffPinUpdate}
              className="royal-card rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-[#F5D061]" />
                <h3 className="text-base font-bold text-[#F8F5EE]">
                  Change Staff Counter PIN
                </h3>
              </div>

              <p className="text-xs text-[#C5B358]/80 leading-relaxed">
                Counter staff use this 4-digit PIN to scan guest QR cards and award stamps or points.
              </p>

              <div className="flex gap-2.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newStaffPin}
                  onChange={(e) => setNewStaffPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="New 4-digit PIN"
                  className="royal-input flex-1 rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-widest tabular-nums min-h-[44px]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF37]/45 bg-[#1B170E] text-[#F5D061] font-bold text-xs cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customer Details & Loyalty Balance Modal */}
      {editingCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-customer-title"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cleanName = editingCustomer.name.trim();
              const cleanMobile = sanitizeMobile(editingCustomer.mobile);
              if (cleanName.length < 2) {
                setEditingCustomer({ ...editingCustomer, error: 'Customer name is required.' });
                return;
              }
              if (!isValidMobile(cleanMobile)) {
                setEditingCustomer({
                  ...editingCustomer,
                  error: 'Enter a valid 10-digit mobile number.',
                });
                return;
              }

              const base = customers.find((c) => c.id === editingCustomer.originalId);
              if (!base) return;

              const updated: Customer = {
                ...base,
                id: cleanMobile,
                mobile: cleanMobile,
                memberId:
                  cleanMobile === base.mobile ? base.memberId : generateMemberId(cleanMobile),
                name: cleanName,
                totalVisits: Math.max(0, Number(editingCustomer.totalVisits) || 0),
                totalSpend: Math.max(0, Number(editingCustomer.totalSpend) || 0),
                cardProgress: editingCustomer.cardProgress,
                updatedAt: new Date().toISOString(),
              };

              const res = onUpdateCustomer(editingCustomer.originalId, updated);
              if (!res.ok) {
                setEditingCustomer({
                  ...editingCustomer,
                  error: res.error || 'Unable to update customer.',
                });
                return;
              }
              setEditingCustomer(null);
            }}
            className="royal-card w-full max-w-lg rounded-2xl p-6 space-y-5 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D4AF37]/20">
              <div>
                <span className="text-xs font-semibold text-[#F5D061]">Edit Member Profile</span>
                <h4 id="edit-customer-title" className="font-royal text-lg font-bold text-[#F8F5EE]">
                  {editingCustomer.name || 'Customer Details'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="p-1.5 rounded-lg text-[#C5B358] hover:text-[#F8F5EE] cursor-pointer"
                aria-label="Close edit modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">Full Name</label>
                <input
                  type="text"
                  value={editingCustomer.name}
                  onChange={(e) =>
                    setEditingCustomer({ ...editingCustomer, name: e.target.value, error: '' })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  10-Digit Phone Number
                </label>
                <input
                  type="tel"
                  maxLength={12}
                  value={editingCustomer.mobile}
                  onChange={(e) =>
                    setEditingCustomer({ ...editingCustomer, mobile: e.target.value, error: '' })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Total Visits
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingCustomer.totalVisits}
                  onChange={(e) =>
                    setEditingCustomer({
                      ...editingCustomer,
                      totalVisits: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#C5B358] mb-1">
                  Total Spend (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingCustomer.totalSpend}
                  onChange={(e) =>
                    setEditingCustomer({
                      ...editingCustomer,
                      totalSpend: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="royal-input w-full rounded-xl px-3.5 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
            </div>

            {/* Manual Stamps & Points Adjustments */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-[#C5B358]">
                Adjust Loyalty Stamps &amp; Points
              </div>
              {cards
                .filter((card) => card.type !== 'vip')
                .map((card) => {
                  const prog = editingCustomer.cardProgress[card.id] || {
                    stamps: 0,
                    points: 0,
                    redeemedCount: 0,
                    couponUsed: false,
                  };
                  return (
                    <div
                      key={card.id}
                      className="rounded-xl bg-[#0D0D10] border border-white/10 p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F8F5EE] truncate">{card.title}</div>
                        <div className="text-[11px] text-[#C5B358]/70 capitalize">
                          {card.type} card
                        </div>
                      </div>

                      {card.type === 'stamp' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-[#C5B358]">Stamps:</span>
                          <input
                            type="number"
                            min={0}
                            max={card.totalStamps || 30}
                            value={prog.stamps}
                            onChange={(e) =>
                              setEditingCustomer({
                                ...editingCustomer,
                                cardProgress: {
                                  ...editingCustomer.cardProgress,
                                  [card.id]: {
                                    ...prog,
                                    stamps: Math.min(
                                      card.totalStamps || 30,
                                      Math.max(0, Number(e.target.value) || 0)
                                    ),
                                  },
                                },
                              })
                            }
                            className="royal-input w-20 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums text-right"
                          />
                        </div>
                      )}

                      {card.type === 'points' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-[#C5B358]">Points:</span>
                          <input
                            type="number"
                            min={0}
                            value={prog.points}
                            onChange={(e) =>
                              setEditingCustomer({
                                ...editingCustomer,
                                cardProgress: {
                                  ...editingCustomer.cardProgress,
                                  [card.id]: {
                                    ...prog,
                                    points: Math.max(0, Number(e.target.value) || 0),
                                  },
                                },
                              })
                            }
                            className="royal-input w-24 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums text-right"
                          />
                        </div>
                      )}

                      {card.type === 'coupon' && (
                        <label className="inline-flex items-center gap-2 text-xs text-[#F8F5EE] cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={prog.couponUsed}
                            onChange={(e) =>
                              setEditingCustomer({
                                ...editingCustomer,
                                cardProgress: {
                                  ...editingCustomer.cardProgress,
                                  [card.id]: {
                                    ...prog,
                                    couponUsed: e.target.checked,
                                  },
                                },
                              })
                            }
                            className="accent-[#D4AF37]"
                          />
                          Marked Used
                        </label>
                      )}
                    </div>
                  );
                })}
            </div>

            {editingCustomer.error && (
              <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/35 rounded-xl px-3 py-2">
                {editingCustomer.error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4AF37]/30 text-xs font-semibold text-[#C5B358] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-gold-gradient text-[#09090B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customer History Modal */}
      {inspectCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="royal-card w-full max-w-lg rounded-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D4AF37]/20">
              <div>
                <span className="text-xs font-mono text-[#F5D061]">{inspectCustomer.memberId}</span>
                <h4 className="font-royal text-lg font-bold text-[#F8F5EE]">
                  {inspectCustomer.name}
                </h4>
                <p className="text-xs text-[#C5B358]/80 font-mono">
                  {formatMobile(inspectCustomer.mobile)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCustomer(null)}
                className="p-1.5 rounded-lg text-[#C5B358] hover:text-[#F8F5EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#C5B358]">Transaction History</div>
              {transactions.filter((t) => t.customerId === inspectCustomer.id).length === 0 ? (
                <p className="text-xs text-[#C5B358]/60 py-4 text-center">No transactions recorded yet.</p>
              ) : (
                transactions
                  .filter((t) => t.customerId === inspectCustomer.id)
                  .map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-xl bg-[#0D0D10] border border-white/10 p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#F8F5EE]">{tx.cardTitle}</div>
                        <div className="text-[11px] text-[#C5B358]/75">
                          {tx.note || tx.action.replace('_', ' ')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-[#F5D061] tabular-nums">
                          {tx.stampsDelta !== 0
                            ? `${tx.stampsDelta > 0 ? '+' : ''}${tx.stampsDelta} st`
                            : tx.pointsDelta !== 0
                              ? `${tx.pointsDelta > 0 ? '+' : ''}${tx.pointsDelta} pts`
                              : 'Redeemed'}
                        </div>
                        <div className="text-[10px] text-[#C5B358]/60">
                          {formatDateTime(tx.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
