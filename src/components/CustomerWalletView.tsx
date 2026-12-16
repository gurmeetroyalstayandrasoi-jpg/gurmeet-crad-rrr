import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Gift,
  Layers,
  LogOut,
  Phone,
  QrCode,
  User,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  CARD_THEMES,
  formatINR,
  formatMobile,
  isValidMobile,
  resolveCustomerVipTier,
  sanitizeMobile,
} from '../data/defaults';
import {
  BusinessProfile,
  Customer,
  LoyaltyCardConfig,
  Transaction,
} from '../types';
import { CardVisual } from './CardVisual';

interface CustomerWalletViewProps {
  profile: BusinessProfile;
  cards: LoyaltyCardConfig[];
  customer: Customer | null;
  existingCustomers: Customer[];
  transactions: Transaction[];
  onSignInOrRegister: (name: string, mobile: string) => void;
  onSignOut: () => void;
  onRequestRedemption: (card: LoyaltyCardConfig, rewardLabel: string, pointsCost?: number) => void;
  onOpenHub: () => void;
}

export function CustomerWalletView({
  profile,
  cards,
  customer,
  existingCustomers,
  transactions,
  onSignInOrRegister,
  onSignOut,
  onRequestRedemption,
  onOpenHub,
}: CustomerWalletViewProps) {
  const [mobileInput, setMobileInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [needsNameStep, setNeedsNameStep] = useState(false);
  const [formError, setFormError] = useState('');

  const activeCards = useMemo(() => cards.filter((c) => c.active), [cards]);
  const [selectedCardId, setSelectedCardId] = useState<string>(activeCards[0]?.id || '');
  const [flippedCardIds, setFlippedCardIds] = useState<Record<string, boolean>>({});
  const [stackMode, setStackMode] = useState<'stack' | 'list'>('stack');

  const effectiveSelectedId = activeCards.some((c) => c.id === selectedCardId)
    ? selectedCardId
    : activeCards[0]?.id || '';

  const selectedCard = activeCards.find((c) => c.id === effectiveSelectedId) || activeCards[0];
  const stackedCards = activeCards.filter((c) => c.id !== effectiveSelectedId);

  const vipCard = activeCards.find((c) => c.type === 'vip');
  const vipTier = customer ? resolveCustomerVipTier(customer, vipCard) : null;

  const customerTransactions = useMemo(
    () => (customer ? transactions.filter((t) => t.customerId === customer.id) : []),
    [customer, transactions]
  );

  const pendingList = useMemo(
    () => (customer ? Object.values(customer.pendingRedemptions || {}) : []),
    [customer]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanMobile = sanitizeMobile(mobileInput);
    if (!isValidMobile(cleanMobile)) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const existing = existingCustomers.find((c) => c.mobile === cleanMobile);
    if (existing) {
      setFormError('');
      setNeedsNameStep(false);
      onSignInOrRegister(existing.name, cleanMobile);
      setMobileInput('');
      setNameInput('');
      return;
    }

    if (!needsNameStep) {
      setNeedsNameStep(true);
      setFormError('');
      return;
    }

    const cleanName = nameInput.trim();
    if (cleanName.length < 2) {
      setFormError('Please enter your full name to issue your Digital Loyalty Card.');
      return;
    }

    setFormError('');
    setNeedsNameStep(false);
    onSignInOrRegister(cleanName, cleanMobile);
    setMobileInput('');
    setNameInput('');
  };

  const toggleFlip = (cardId: string) => {
    setFlippedCardIds((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  // CLEAN DIGITAL WALLET UNLOCK SCREEN
  if (!customer) {
    return (
      <div className="max-w-md mx-auto space-y-5">
        <div className="royal-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold tracking-wide text-[#C5B358]">
              Digital Loyalty Wallet
            </p>
            <h2 className="font-royal text-2xl sm:text-3xl font-bold text-gold-gradient">
              Access Your Cards
            </h2>
            <p className="text-sm text-[#F8F5EE]/70 leading-relaxed">
              Enter your 10-digit mobile number to view your stamps, dining points, and privilege vouchers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="wallet-mobile" className="block text-xs font-medium text-[#C5B358] mb-1.5">
                Mobile Number
              </label>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-[#D4AF37]/70 absolute left-3.5 pointer-events-none" />
                <span className="absolute left-10 text-sm font-mono text-[#C5B358]/80 select-none">
                  +91
                </span>
                <input
                  id="wallet-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={12}
                  value={mobileInput}
                  disabled={needsNameStep}
                  onChange={(e) => {
                    setMobileInput(e.target.value);
                    setFormError('');
                  }}
                  placeholder="98765 43210"
                  className="royal-input w-full rounded-xl pl-[74px] pr-4 py-3 text-sm font-mono tabular-nums min-h-[48px] disabled:opacity-70"
                  autoFocus
                />
              </div>
              {needsNameStep && (
                <button
                  type="button"
                  onClick={() => {
                    setNeedsNameStep(false);
                    setNameInput('');
                    setFormError('');
                  }}
                  className="mt-1.5 text-xs text-[#F5D061] hover:underline cursor-pointer"
                >
                  Change mobile number
                </button>
              )}
            </div>

            {needsNameStep && (
              <div className="space-y-1.5">
                <label htmlFor="wallet-name" className="block text-xs font-medium text-[#C5B358]">
                  First Visit · Enter Your Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#D4AF37]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="wallet-name"
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      setFormError('');
                    }}
                    placeholder="Your Full Name"
                    className="royal-input w-full rounded-xl pl-10 pr-4 py-3 text-sm min-h-[48px]"
                    autoFocus
                  />
                </div>
              </div>
            )}

            {formError && (
              <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl px-3.5 py-2.5">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(212,175,55,0.22)] cursor-pointer"
            >
              <span>{needsNameStep ? 'Create My Loyalty Cards' : 'Unlock My Cards'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={onOpenHub}
          className="w-full min-h-[48px] royal-card royal-card-hover rounded-2xl px-5 py-3.5 flex items-center justify-between text-sm text-[#F8F5EE] cursor-pointer"
        >
          <span>Explore Pure Veg Menu, Free Wi-Fi &amp; Directions</span>
          <ArrowRight className="w-4 h-4 text-[#D4AF37] shrink-0" />
        </button>
      </div>
    );
  }

  // UNLOCKED APPLE-WALLET STYLE CARDS VIEW
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Member Header */}
      <div className="royal-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#1C180E] border border-[#D4AF37]/45 flex items-center justify-center text-[#F5D061] shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#F8F5EE] truncate">
              {customer.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C5B358] font-mono tabular-nums mt-0.5">
              <span>{customer.memberId}</span>
              <span aria-hidden="true">·</span>
              <span>{formatMobile(customer.mobile)}</span>
              {vipTier && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans font-semibold text-[#F5D061]">{vipTier.name}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#D4AF37]/15">
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-[#C5B358]/70 block text-[11px]">Visits</span>
              <span className="font-bold text-[#F8F5EE] tabular-nums">{customer.totalVisits}</span>
            </div>
            <div>
              <span className="text-[#C5B358]/70 block text-[11px]">Spend</span>
              <span className="font-bold text-[#F8F5EE] tabular-nums">₹{formatINR(customer.totalSpend)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[#D4AF37]/30 text-[#C5B358] hover:text-[#F8F5EE] hover:border-[#D4AF37]/60 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch
          </button>
        </div>
      </div>

      {/* Pending Counter Verification Codes */}
      {pendingList.length > 0 && (
        <div className="rounded-2xl border border-[#F5D061]/55 bg-gradient-to-r from-[#1F190C] via-[#141417] to-[#1F190C] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#F5D061]">
            <Gift className="w-4 h-4" />
            Show This Code at the Counter to Redeem
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {pendingList.map((item) => (
              <div
                key={item.cardId}
                className="rounded-xl bg-black/50 border border-[#D4AF37]/40 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F8F5EE] truncate">
                    {item.rewardLabel}
                  </div>
                  <div className="text-[11px] text-[#C5B358]/80 mt-0.5">
                    6-Digit Verification Code
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-gold-gradient text-[#09090B] font-mono font-bold text-base tracking-widest tabular-nums shrink-0">
                  {item.code}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Wallet View Mode Switcher */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-sm font-semibold text-[#F8F5EE]">
            Wallet Passes ({activeCards.length})
          </h3>
        </div>

        {activeCards.length > 1 && (
          <div className="inline-flex rounded-xl bg-[#141417] border border-[#D4AF37]/25 p-1">
            <button
              type="button"
              onClick={() => setStackMode('stack')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                stackMode === 'stack'
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              Wallet Stack
            </button>
            <button
              type="button"
              onClick={() => setStackMode('list')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                stackMode === 'list'
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              All Cards
            </button>
          </div>
        )}
      </div>

      {activeCards.length === 0 ? (
        <div className="royal-card rounded-2xl p-8 text-center space-y-2">
          <QrCode className="w-8 h-8 text-[#D4AF37]/60 mx-auto" />
          <p className="text-sm font-medium text-[#F8F5EE]">No Active Cards Available</p>
          <p className="text-xs text-[#C5B358]/75">
            Please check back soon for upcoming rewards at {profile.businessName}.
          </p>
        </div>
      ) : stackMode === 'stack' && selectedCard ? (
        <div className="space-y-4">
          <CardVisual
            card={selectedCard}
            businessName={profile.businessName}
            customer={customer}
            transactions={customerTransactions}
            flipped={Boolean(flippedCardIds[selectedCard.id])}
            onToggleFlip={() => toggleFlip(selectedCard.id)}
            onRequestRedeem={(rewardLabel, pointsCost) =>
              onRequestRedemption(selectedCard, rewardLabel, pointsCost)
            }
          />

          {stackedCards.length > 0 && (
            <div className="pt-2">
              <div className="text-xs font-medium text-[#C5B358]/75 mb-2.5 px-1">
                Tap a pass below to bring it forward
              </div>
              <div className="space-y-0">
                {stackedCards.map((card, idx) => {
                  const theme = CARD_THEMES[card.theme] || CARD_THEMES['royal-gold'];
                  const prog = customer.cardProgress?.[card.id] || {
                    stamps: 0,
                    points: 0,
                    redeemedCount: 0,
                    couponUsed: false,
                  };
                  const statusLabel =
                    card.type === 'stamp'
                      ? `${prog.stamps}/${card.totalStamps || 10} Stamps`
                      : card.type === 'points'
                        ? `${formatINR(prog.points)} Pts`
                        : card.type === 'vip'
                          ? resolveCustomerVipTier(customer, card).name
                          : prog.couponUsed
                            ? 'Redeemed'
                            : card.couponBenefit || 'Available';

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setSelectedCardId(card.id)}
                      style={{ marginTop: idx === 0 ? '0px' : '-10px', zIndex: idx + 1 }}
                      className={`relative w-full text-left ${theme.surfaceClass} rounded-2xl px-5 py-4 min-h-[68px] flex items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-1.5 cursor-pointer shadow-[0_-6px_24px_rgba(0,0,0,0.65)]`}
                    >
                      <div className="min-w-0">
                        <div className="font-royal text-sm sm:text-base font-bold text-[#F8F5EE] truncate">
                          {card.title}
                        </div>
                        <div className={`text-xs truncate ${theme.accentText}`}>
                          {card.subtitle || card.rewardDescription}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono font-semibold text-[#F8F5EE] tabular-nums">
                          {statusLabel}
                        </span>
                        <CheckCircle2 className={`w-4 h-4 ${theme.accentText}`} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {activeCards.map((card) => (
            <CardVisual
              key={card.id}
              card={card}
              businessName={profile.businessName}
              customer={customer}
              transactions={customerTransactions}
              flipped={Boolean(flippedCardIds[card.id])}
              onToggleFlip={() => toggleFlip(card.id)}
              onRequestRedeem={(rewardLabel, pointsCost) =>
                onRequestRedemption(card, rewardLabel, pointsCost)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
