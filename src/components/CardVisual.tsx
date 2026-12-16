import {
  Award,
  CheckCircle2,
  Clock,
  Coffee,
  Crown,
  Flame,
  Gift,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Utensils,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CARD_THEMES,
  formatDateTime,
  formatINR,
  resolveCustomerVipTier,
} from '../data/defaults';
import {
  Customer,
  LoyaltyCardConfig,
  StampIconName,
  Transaction,
} from '../types';

interface CardVisualProps {
  card: LoyaltyCardConfig;
  businessName: string;
  customer?: Customer | null;
  transactions?: Transaction[];
  flipped?: boolean;
  onToggleFlip?: () => void;
  onRequestRedeem?: (rewardLabel: string, pointsCost?: number) => void;
  previewMode?: boolean;
}

function StampGlyph({
  iconName,
  filled,
  className = 'w-4 h-4',
}: {
  iconName?: StampIconName;
  filled: boolean;
  className?: string;
}) {
  const colorClass = filled ? 'text-[#09090B]' : 'text-[#D4AF37]/40';
  switch (iconName) {
    case 'Star':
      return <Star className={`${className} ${colorClass}`} fill={filled ? 'currentColor' : 'none'} />;
    case 'Utensils':
      return <Utensils className={`${className} ${colorClass}`} />;
    case 'Coffee':
      return <Coffee className={`${className} ${colorClass}`} />;
    case 'Flame':
      return <Flame className={`${className} ${colorClass}`} fill={filled ? 'currentColor' : 'none'} />;
    case 'Crown':
    default:
      return <Crown className={`${className} ${colorClass}`} fill={filled ? 'currentColor' : 'none'} />;
  }
}

function CardTypeIcon({ type }: { type: LoyaltyCardConfig['type'] }) {
  switch (type) {
    case 'stamp':
      return <Crown className="w-3.5 h-3.5" />;
    case 'points':
      return <Sparkles className="w-3.5 h-3.5" />;
    case 'vip':
      return <ShieldCheck className="w-3.5 h-3.5" />;
    case 'coupon':
      return <Ticket className="w-3.5 h-3.5" />;
  }
}

export function CardVisual({
  card,
  businessName,
  customer,
  transactions = [],
  flipped = false,
  onToggleFlip,
  onRequestRedeem,
  previewMode = false,
}: CardVisualProps) {
  const theme = CARD_THEMES[card.theme] || CARD_THEMES['royal-gold'];
  const progress = customer?.cardProgress?.[card.id] || {
    stamps: previewMode ? Math.min(7, card.totalStamps || 10) : 0,
    points: previewMode ? 320 : 0,
    redeemedCount: 0,
    couponUsed: false,
  };
  const pending = customer?.pendingRedemptions?.[card.id];

  const totalStamps = Math.max(1, card.totalStamps || 10);
  const currentStamps = Math.min(totalStamps, progress.stamps);
  const stampPercent = Math.round((currentStamps / totalStamps) * 100);
  const stampsUnlocked = currentStamps >= totalStamps;

  const catalogItems = card.catalogItems || [];
  const nextCatalogItem =
    catalogItems.find((item) => progress.points < item.pointsCost) ||
    catalogItems[catalogItems.length - 1];
  const pointsTarget = nextCatalogItem?.pointsCost || 500;
  const pointsPercent = Math.min(100, Math.round((progress.points / Math.max(1, pointsTarget)) * 100));

  const fallbackCustomer: Customer = customer || {
    id: '9876543210',
    memberId: 'GR-8492',
    name: 'Royal Guest',
    mobile: '9876543210',
    totalVisits: 7,
    totalSpend: 5400,
    totalRewardsRedeemed: 0,
    cardProgress: {},
    pendingRedemptions: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const activeTier = resolveCustomerVipTier(fallbackCustomer, card);
  const sortedTiers = (card.tiers || []).slice().sort((a, b) => a.minSpend - b.minSpend);
  const nextTier = sortedTiers.find(
    (t) => fallbackCustomer.totalVisits < t.minVisits && fallbackCustomer.totalSpend < t.minSpend
  );

  const cardTransactions = transactions
    .filter((tx) => tx.cardId === card.id)
    .slice(0, 4);

  const canFlip = Boolean(onToggleFlip) && !previewMode;
  const typeLabel =
    card.type === 'stamp'
      ? 'Stamp Pass'
      : card.type === 'points'
        ? 'Points Pass'
        : card.type === 'vip'
          ? 'VIP Tier'
          : 'Privilege Voucher';

  return (
    <div className="card-3d-perspective w-full">
      <div className={`card-3d-inner ${flipped ? 'is-flipped' : ''}`}>
        {/* FRONT FACE */}
        <div
          className={`card-3d-face ${theme.surfaceClass} rounded-[24px] p-5 sm:p-6 min-h-[368px] flex flex-col justify-between relative overflow-hidden`}
        >
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full opacity-15 blur-3xl"
            style={{ backgroundColor: theme.dotColor }}
            aria-hidden="true"
          />

          {/* Card Header */}
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F8F5EE]/70">
                <span className={theme.accentText}>
                  <CardTypeIcon type={card.type} />
                </span>
                <span className="truncate">{businessName}</span>
              </div>
              <h3 className="mt-1.5 font-royal text-xl sm:text-2xl font-bold text-[#F8F5EE] leading-snug">
                {card.title || 'Loyalty Pass'}
              </h3>
              {card.subtitle && (
                <p className={`mt-0.5 text-xs sm:text-sm font-medium ${theme.accentText}`}>
                  {card.subtitle}
                </p>
              )}
            </div>

            <div className="text-right shrink-0 space-y-0.5">
              <div className={`text-[11px] font-semibold ${theme.accentText}`}>
                {typeLabel}
              </div>
              {!previewMode && customer && (
                <div className="text-xs font-mono tabular-nums text-[#F8F5EE]/75">
                  {customer.memberId}
                </div>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div className="relative z-10 my-5">
            {card.type === 'stamp' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#F8F5EE]/85 font-medium">{card.rewardDescription}</span>
                  <span className={`font-mono font-bold tabular-nums shrink-0 ${theme.accentText}`}>
                    {currentStamps} / {totalStamps}
                  </span>
                </div>

                <div
                  className={`grid gap-2 ${
                    totalStamps <= 6
                      ? 'grid-cols-6'
                      : totalStamps <= 10
                        ? 'grid-cols-5'
                        : 'grid-cols-6'
                  }`}
                >
                  {Array.from({ length: totalStamps }).map((_, idx) => {
                    const filled = idx < currentStamps;
                    const isMilestone = idx === totalStamps - 1;
                    return (
                      <div
                        key={idx}
                        className={`aspect-square rounded-xl flex items-center justify-center border transition-all duration-200 ${
                          filled
                            ? 'bg-gold-gradient border-[#F5D061] shadow-[0_4px_14px_rgba(212,175,55,0.32)]'
                            : isMilestone
                              ? 'bg-black/40 border-dashed border-[#F5D061]/55'
                              : 'bg-black/35 border-white/12'
                        }`}
                      >
                        <StampGlyph
                          iconName={card.stampIcon}
                          filled={filled}
                          className="w-4 h-4 sm:w-5 sm:h-5"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="h-1.5 w-full rounded-full bg-black/50 overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gold-gradient transition-all duration-500"
                    style={{ width: `${stampPercent}%` }}
                  />
                </div>
              </div>
            )}

            {card.type === 'points' && (
              <div className="space-y-4">
                <div className="flex items-end justify-between gap-4 rounded-2xl bg-black/35 border border-white/10 p-4">
                  <div>
                    <span className="text-[11px] text-[#F8F5EE]/65 block">
                      Available Points
                    </span>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold tabular-nums text-gold-gradient gold-glow-text">
                        {formatINR(progress.points)}
                      </span>
                      <span className={`text-xs font-semibold ${theme.accentText}`}>PTS</span>
                    </div>
                  </div>
                  <div className="text-right text-xs text-[#F8F5EE]/75">
                    <div className="font-semibold text-[#F8F5EE] tabular-nums">
                      +{card.pointsPerUnit || 10} pts / ₹{card.spendUnit || 100}
                    </div>
                    <div className="text-[11px] text-[#F8F5EE]/55">Credited at billing</div>
                  </div>
                </div>

                {catalogItems.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#F8F5EE]/70">
                      <span>Reward Catalog</span>
                      {nextCatalogItem && (
                        <span className="tabular-nums">
                          {progress.points >= nextCatalogItem.pointsCost
                            ? 'Reward Unlocked'
                            : `${nextCatalogItem.pointsCost - progress.points} pts to ${nextCatalogItem.title}`}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/50 overflow-hidden border border-white/10">
                      <div
                        className="h-full bg-gold-gradient transition-all duration-500"
                        style={{ width: `${pointsPercent}%` }}
                      />
                    </div>
                    <div className="space-y-1.5 pt-1">
                      {catalogItems.slice(0, 3).map((item) => {
                        const unlocked = progress.points >= item.pointsCost;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-black/35 border border-white/10 px-3.5 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[#F8F5EE] truncate">{item.title}</div>
                              <div className={`text-[11px] font-mono tabular-nums ${theme.accentText}`}>
                                {item.pointsCost} pts
                              </div>
                            </div>
                            {!previewMode && onRequestRedeem ? (
                              unlocked && !pending ? (
                                <button
                                  type="button"
                                  onClick={() => onRequestRedeem(item.title, item.pointsCost)}
                                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg text-[11px] font-bold bg-gold-gradient text-[#09090B] shrink-0 cursor-pointer"
                                >
                                  Redeem
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#F8F5EE]/50 shrink-0 tabular-nums">
                                  {pending ? 'Pending' : `${item.pointsCost - progress.points} left`}
                                </span>
                              )
                            ) : (
                              <Gift className={`w-4 h-4 shrink-0 ${unlocked ? 'text-[#F5D061]' : 'text-white/30'}`} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {card.type === 'vip' && (
              <div className="space-y-3.5">
                <div className="rounded-2xl bg-black/40 border border-white/12 p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#F8F5EE]/65">Current Tier</div>
                    <div className="mt-1 flex items-center gap-2">
                      <Award className={`w-5 h-5 ${theme.accentText}`} />
                      <span className="font-royal text-xl font-bold text-[#F8F5EE]">
                        {activeTier.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#F8F5EE]/75">
                      {card.rewardDescription || 'Automatic lifetime tier benefits'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold tabular-nums text-gold-gradient">
                      {activeTier.discountPercent}%
                    </div>
                    <div className="text-[11px] text-[#F8F5EE]/70">Bill Discount</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-black/30 border border-white/10 p-3">
                    <span className="text-[#F8F5EE]/60 block text-[11px]">Total Visits</span>
                    <span className="mt-0.5 block text-base font-bold tabular-nums text-[#F8F5EE]">
                      {fallbackCustomer.totalVisits}
                    </span>
                  </div>
                  <div className="rounded-xl bg-black/30 border border-white/10 p-3">
                    <span className="text-[#F8F5EE]/60 block text-[11px]">Lifetime Spend</span>
                    <span className="mt-0.5 block text-base font-bold tabular-nums text-[#F8F5EE]">
                      ₹{formatINR(fallbackCustomer.totalSpend)}
                    </span>
                  </div>
                </div>

                {nextTier && (
                  <p className="text-xs text-[#F8F5EE]/75">
                    Next upgrade: <span className={`font-semibold ${theme.accentText}`}>{nextTier.name}</span> ({nextTier.discountPercent}% off) at {nextTier.minVisits} visits or ₹{formatINR(nextTier.minSpend)} spend.
                  </p>
                )}
              </div>
            )}

            {card.type === 'coupon' && (
              <div className="space-y-3.5">
                <div className="rounded-2xl border border-dashed border-[#F5D061]/50 bg-black/40 p-5 text-center space-y-1.5">
                  <div className="text-[11px] tracking-wider text-[#F8F5EE]/65">
                    Member Privilege
                  </div>
                  <div className="font-royal text-2xl font-bold text-gold-gradient">
                    {card.couponBenefit || 'Special Member Offer'}
                  </div>
                  <p className="text-xs text-[#F8F5EE]/80">{card.rewardDescription}</p>
                </div>

                <div className="flex items-center justify-between text-xs text-[#F8F5EE]/75 px-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Valid till {card.expiryDate || '2026-12-31'}
                  </span>
                  <span className="font-medium">
                    {progress.couponUsed ? 'Redeemed' : card.singleUse ? 'Single Use' : 'Reusable'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Card Footer */}
          <div className="relative z-10 pt-3.5 border-t border-white/12 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex-1 min-w-[160px]">
              {pending ? (
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1D180E]/90 border border-[#F5D061]/50 text-xs">
                  <span className="text-[#C5B358]">Counter Code</span>
                  <span className="font-mono font-bold tracking-widest text-sm text-[#F5D061] tabular-nums">
                    {pending.code}
                  </span>
                </div>
              ) : !previewMode && onRequestRedeem && card.type === 'stamp' && stampsUnlocked ? (
                <button
                  type="button"
                  onClick={() => onRequestRedeem(card.rewardDescription)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-gold-gradient text-[#09090B] shadow-[0_6px_20px_rgba(212,175,55,0.38)] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  Redeem Reward
                </button>
              ) : !previewMode && onRequestRedeem && card.type === 'coupon' && !progress.couponUsed ? (
                <button
                  type="button"
                  onClick={() => onRequestRedeem(card.couponBenefit || card.title)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-gold-gradient text-[#09090B] shadow-[0_6px_20px_rgba(212,175,55,0.3)] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  Redeem Offer
                </button>
              ) : card.type === 'coupon' && progress.couponUsed ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  Voucher Used
                </span>
              ) : (
                <div className="text-xs text-[#F8F5EE]/80">
                  <span className="font-semibold text-[#F8F5EE]">
                    {customer ? customer.name : 'Valued Guest'}
                  </span>
                  {progress.redeemedCount > 0 && (
                    <span className="ml-2 text-[#F8F5EE]/55 tabular-nums">
                      · {progress.redeemedCount} redeemed
                    </span>
                  )}
                </div>
              )}
            </div>

            {canFlip && (
              <button
                type="button"
                onClick={onToggleFlip}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-black/45 border border-white/20 text-[#F8F5EE] hover:border-[#D4AF37]/60 hover:text-[#F5D061] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Flip for QR
              </button>
            )}
          </div>
        </div>

        {/* BACK FACE */}
        <div
          className={`card-3d-face card-3d-back ${theme.surfaceClass} absolute inset-0 rounded-[24px] p-5 sm:p-6 flex flex-col justify-between overflow-y-auto`}
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/15">
            <div className="min-w-0">
              <div className={`text-[11px] font-semibold ${theme.accentText}`}>
                Member Pass · Scan at Counter
              </div>
              <div className="font-royal text-base font-bold text-[#F8F5EE] truncate">
                {customer ? `${customer.name} · ${customer.memberId}` : card.title}
              </div>
            </div>
            {canFlip && (
              <button
                type="button"
                onClick={onToggleFlip}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-black/50 border border-white/20 text-[#F8F5EE] hover:border-[#D4AF37] cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Front
              </button>
            )}
          </div>

          <div className="my-3 flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-white p-2.5 rounded-2xl shadow-lg shrink-0">
              <QRCodeSVG
                value={customer?.mobile || '9876543210'}
                size={112}
                bgColor="#FFFFFF"
                fgColor="#09090B"
                level="M"
              />
            </div>

            <div className="flex-1 min-w-0 w-full space-y-2">
              <div className="text-[11px] text-[#F8F5EE]/70 font-semibold">
                Recent Card Activity
              </div>
              {cardTransactions.length === 0 ? (
                <p className="text-xs text-[#F8F5EE]/65 leading-relaxed">
                  Present this QR code at the {businessName} counter when settling your bill.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {cardTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 text-[11px] rounded-lg bg-black/35 border border-white/10 px-2.5 py-1.5"
                    >
                      <span className="truncate text-[#F8F5EE]/85">
                        {tx.note || tx.action.replace('_', ' ')}
                      </span>
                      <span className="font-mono text-[#F5D061] shrink-0 tabular-nums">
                        {tx.stampsDelta !== 0
                          ? `${tx.stampsDelta > 0 ? '+' : ''}${tx.stampsDelta} st`
                          : tx.pointsDelta !== 0
                            ? `${tx.pointsDelta > 0 ? '+' : ''}${tx.pointsDelta} pts`
                            : formatDateTime(tx.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2.5 border-t border-white/15 text-[11px] leading-relaxed text-[#F8F5EE]/65">
            <span className="font-semibold text-[#F8F5EE]/85">Terms: </span>
            {card.terms || 'Present digital wallet QR at billing counter before invoice generation.'}
          </div>
        </div>
      </div>
    </div>
  );
}
