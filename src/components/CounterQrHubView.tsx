import {
  ArrowRight,
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Navigation,
  PhoneCall,
  Search,
  Star,
  Utensils,
  Wallet,
  Wifi,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildWhatsAppOrderUrl, formatINR } from '../data/defaults';
import {
  BusinessProfile,
  Customer,
  MenuCategory,
  MenuItem,
  Offer,
} from '../types';

interface CounterQrHubViewProps {
  profile: BusinessProfile;
  customer: Customer | null;
  activeCardsCount: number;
  menuItems: MenuItem[];
  offers: Offer[];
  onOpenWallet: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const MENU_CATEGORIES: ('All' | MenuCategory)[] = [
  'All',
  'Paneer Specials',
  'Starters',
  'Main Course',
  'Breads & Rice',
  'Beverages & Combos',
];

export function CounterQrHubView({
  profile,
  customer,
  activeCardsCount,
  menuItems,
  offers,
  onOpenWallet,
  onToast,
}: CounterQrHubViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedWifi, setCopiedWifi] = useState(false);

  const activeOffers = useMemo(() => offers.filter((o) => o.active), [offers]);
  const availableMenu = useMemo(() => menuItems.filter((m) => m.available), [menuItems]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableMenu.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      const queryMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [availableMenu, selectedCategory, searchQuery]);

  const handleCopyWifi = async () => {
    try {
      await navigator.clipboard.writeText(profile.wifiPassword);
      setCopiedWifi(true);
      onToast('success', 'Wi-Fi password copied to clipboard.');
      setTimeout(() => setCopiedWifi(false), 2400);
    } catch {
      onToast('info', `Wi-Fi Password: ${profile.wifiPassword}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* HERO QUICK ACCESS BAR */}
      <section className="royal-card rounded-3xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#C5B358]">
            <span className={profile.isOpen ? 'text-emerald-300 font-semibold' : 'text-red-300 font-semibold'}>
              {profile.isOpen ? 'Open Now' : 'Currently Closed'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{profile.tagline}</span>
          </div>
          <h2 className="font-royal text-xl sm:text-2xl font-bold text-gold-gradient">
            Menu &amp; Guest Hub
          </h2>
          <p className="inline-flex items-start gap-1.5 text-xs sm:text-sm text-[#F8F5EE]/75">
            <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <span>{profile.location}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWallet}
          className="min-h-[48px] px-5 py-3 rounded-2xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(212,175,55,0.24)] cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Wallet className="w-4 h-4" />
          <span>
            {customer ? `My Loyalty Cards (${activeCardsCount})` : 'Open My Loyalty Cards'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* FREE WI-FI + DIRECT ACTION CARDS */}
      <section className="grid gap-4 lg:grid-cols-5">
        {/* Free Guest Wi-Fi Card */}
        <div className="lg:col-span-2 royal-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1C180E] border border-[#D4AF37]/40 flex items-center justify-center text-[#F5D061] shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8F5EE]">Free Guest Wi-Fi</h3>
              <p className="text-xs text-[#C5B358]/80">Dining &amp; Royal Stay Access</p>
            </div>
          </div>

          <div className="space-y-2 text-xs py-2 border-y border-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#C5B358]/75">Network</span>
              <span className="font-mono font-semibold text-[#F8F5EE]">{profile.wifiSsid}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#C5B358]/75">Password</span>
              <span className="font-mono font-semibold text-[#F5D061]">{profile.wifiPassword}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyWifi}
            className="w-full min-h-[44px] rounded-xl border border-[#D4AF37]/45 bg-[#1B170E] hover:bg-[#252013] text-[#F5D061] font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copiedWifi ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                Password Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Wi-Fi Password
              </>
            )}
          </button>
        </div>

        {/* 2x2 Quick Links Grid */}
        <div className="lg:col-span-3 grid grid-cols-2 gap-3">
          <a
            href={buildWhatsAppOrderUrl(
              profile.primaryPhone,
              `Hello ${profile.businessName}, I would like to place a food order / inquiry.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="royal-card royal-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3 min-h-[116px]"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-300">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#F8F5EE]">Order on WhatsApp</div>
              <div className="text-xs text-[#C5B358]/80 mt-0.5 font-mono tabular-nums">
                +91 {profile.primaryPhone}
              </div>
            </div>
          </a>

          <a
            href={profile.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="royal-card royal-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3 min-h-[116px]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#1C180E] border border-[#D4AF37]/40 flex items-center justify-center text-[#F5D061]">
              <Star className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#F8F5EE]">Rate on Google</div>
              <div className="text-xs text-[#C5B358]/80 mt-0.5">Share your dining review</div>
            </div>
          </a>

          <a
            href={profile.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="royal-card royal-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3 min-h-[116px]"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-950/60 border border-amber-500/40 flex items-center justify-center text-amber-300">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#F8F5EE]">Location</div>
              <div className="text-xs text-[#C5B358]/80 mt-0.5">Open in Google Maps</div>
            </div>
          </a>

          <a
            href={`tel:${profile.primaryPhone}`}
            className="royal-card royal-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3 min-h-[116px]"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-950/60 border border-sky-500/40 flex items-center justify-center text-sky-300">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#F8F5EE]">Call Reception</div>
              <div className="text-xs text-[#C5B358]/80 mt-0.5 font-mono tabular-nums">
                {profile.primaryPhone} · {profile.secondaryPhone}
              </div>
            </div>
          </a>
        </div>
      </section>

      {/* ACTIVE OFFERS */}
      {activeOffers.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-semibold tracking-wider text-[#C5B358] px-1">
            Featured Dining &amp; Stay Offers
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {activeOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#1A160D] via-[#141417] to-[#111114] p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  {offer.badge && (
                    <div className="text-[11px] font-semibold text-[#F5D061] mb-1">
                      {offer.badge}
                    </div>
                  )}
                  <h4 className="text-sm sm:text-base font-bold text-[#F8F5EE] leading-snug">
                    {offer.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#F8F5EE]/70 leading-relaxed">
                    {offer.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="self-start text-xs font-semibold text-[#F5D061] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  View in Loyalty Wallet
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* DIGITAL PURE VEG & PANEER MENU */}
      <section className="royal-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1C180E] border border-[#D4AF37]/40 flex items-center justify-center text-[#F5D061] shrink-0">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-royal text-lg sm:text-xl font-bold text-[#F8F5EE]">
                Pure Veg &amp; Paneer Menu
              </h3>
              <p className="text-xs text-[#C5B358]/80">
                100% Pure Vegetarian · Tap any item to order on WhatsApp
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#C5B358]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search paneer, thali, naan..."
              className="royal-input w-full rounded-xl pl-9 pr-3.5 py-2 text-xs min-h-[42px]"
            />
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {MENU_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'bg-[#0D0D10] border border-[#D4AF37]/25 text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredMenu.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#C5B358]/70">
            No dishes found matching &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-[#0D0D10] border border-[#D4AF37]/20 hover:border-[#D4AF37]/45 p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-[3px] border border-emerald-400 flex items-center justify-center shrink-0"
                        title="Pure Veg"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      </span>
                      <h4 className="text-sm font-bold text-[#F8F5EE] truncate">{item.name}</h4>
                    </div>
                    {item.description && (
                      <p className="mt-1.5 text-xs text-[#F8F5EE]/65 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-bold text-[#F5D061] tabular-nums">
                      ₹{formatINR(item.price)}
                    </div>
                    {item.isBestseller && (
                      <span className="mt-1 inline-block text-[10px] font-semibold text-amber-300">
                        Bestseller
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
                  <span className="text-[11px] text-[#C5B358]/70">{item.category}</span>
                  <a
                    href={buildWhatsAppOrderUrl(
                      profile.primaryPhone,
                      `Hello ${profile.businessName}, please prepare 1x ${item.name} (₹${item.price}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-emerald-200"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Order on WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
