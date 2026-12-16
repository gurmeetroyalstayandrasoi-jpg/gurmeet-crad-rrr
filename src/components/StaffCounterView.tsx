import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  KeyRound,
  Lock,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserPlus,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  formatDateTime,
  formatINR,
  formatMobile,
  isValidMobile,
  resolveCustomerVipTier,
  sanitizeMobile,
} from '../data/defaults';
import {
  Customer,
  LoyaltyCardConfig,
  Transaction,
} from '../types';
import { verifyStaffPin } from '../utils/security';
import { QRScannerModal } from './QRScannerModal';

interface StaffCounterViewProps {
  cards: LoyaltyCardConfig[];
  customers: Customer[];
  transactions: Transaction[];
  onCreateWalkInCustomer: (name: string, mobile: string) => Customer;
  onAddStamp: (customerId: string, card: LoyaltyCardConfig, billAmount: number) => void;
  onAddPoints: (customerId: string, card: LoyaltyCardConfig, billAmount: number) => void;
  onRecordVipVisit: (customerId: string, card: LoyaltyCardConfig, billAmount: number) => void;
  onApproveRedemption: (
    customerId: string,
    card: LoyaltyCardConfig,
    rewardLabel: string,
    pointsCost?: number,
    verificationCode?: string
  ) => void;
}

export function StaffCounterView({
  cards,
  customers,
  transactions,
  onCreateWalkInCustomer,
  onAddStamp,
  onAddPoints,
  onRecordVipVisit,
  onApproveRedemption,
}: StaffCounterViewProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinError, setPinError] = useState('');

  const [lookupQuery, setLookupQuery] = useState('');
  const [codeLookup, setCodeLookup] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [billInput, setBillInput] = useState<string>('500');
  const [scannerOpen, setScannerOpen] = useState(false);

  const [showWalkInForm, setShowWalkInForm] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInMobile, setWalkInMobile] = useState('');
  const [walkInError, setWalkInError] = useState('');

  const activeCards = useMemo(() => cards.filter((c) => c.active), [cards]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const effectiveCardId = activeCards.some((c) => c.id === selectedCardId)
    ? selectedCardId
    : activeCards[0]?.id || '';
  const selectedCard = activeCards.find((c) => c.id === effectiveCardId) || activeCards[0];

  const matchingCustomers = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return customers.slice(0, 6);
    const digits = sanitizeMobile(q);
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.memberId.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        (digits.length >= 4 && c.mobile.includes(digits))
    );
  }, [customers, lookupQuery]);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput.trim())) {
      setPinError('Enter your 4-digit Counter PIN.');
      return;
    }
    setPinChecking(true);
    setPinError('');
    const valid = await verifyStaffPin(pinInput);
    setPinChecking(false);

    if (valid) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Incorrect Counter PIN. Access denied.');
    }
  };

  const handleQrOrLookupResult = (raw: string) => {
    setScannerOpen(false);
    const q = raw.trim().toUpperCase();
    const digits = sanitizeMobile(raw);
    const found = customers.find(
      (c) => c.mobile === digits || c.memberId.toUpperCase() === q
    );
    if (found) {
      setSelectedCustomerId(found.id);
      setLookupQuery(found.mobile);
    } else {
      setLookupQuery(raw);
      if (isValidMobile(digits)) {
        setWalkInMobile(digits);
        setShowWalkInForm(true);
      }
    }
  };

  const handleCodeVerify = (e: FormEvent) => {
    e.preventDefault();
    const code = codeLookup.trim();
    if (!code) return;
    for (const cust of customers) {
      const entries = Object.values(cust.pendingRedemptions || {});
      const match = entries.find((p) => p.code === code);
      if (match) {
        setSelectedCustomerId(cust.id);
        setSelectedCardId(match.cardId);
        setCodeLookup('');
        return;
      }
    }
  };

  const handleWalkInSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanMobile = sanitizeMobile(walkInMobile);
    if (!walkInName.trim()) {
      setWalkInError('Enter guest name.');
      return;
    }
    if (!isValidMobile(cleanMobile)) {
      setWalkInError('Enter a valid 10-digit mobile number.');
      return;
    }
    const created = onCreateWalkInCustomer(walkInName.trim(), cleanMobile);
    setSelectedCustomerId(created.id);
    setShowWalkInForm(false);
    setWalkInName('');
    setWalkInMobile('');
    setWalkInError('');
  };

  // STRICT 4-DIGIT PIN LOCK SCREEN (ZERO DATA EXPOSED UNTIL UNLOCKED)
  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto py-4">
        <div className="royal-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1C180E] border border-[#D4AF37]/45 flex items-center justify-center text-[#F5D061] mx-auto">
            <KeyRound className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-royal text-2xl font-bold text-gold-gradient">
              Staff Counter Locked
            </h2>
            <p className="text-xs sm:text-sm text-[#C5B358]/80 leading-relaxed">
              Enter your 4-digit counter PIN to scan guest cards, issue stamps or points, and approve redemptions.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4 text-left">
            <div>
              <label htmlFor="staff-pin-input" className="block text-xs font-medium text-[#C5B358] mb-1.5">
                4-Digit Counter PIN
              </label>
              <input
                id="staff-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError('');
                }}
                placeholder="••••"
                className="royal-input w-full rounded-xl px-4 py-3 text-center text-xl font-mono tracking-[0.45em] tabular-nums min-h-[50px]"
                autoFocus
              />
            </div>

            {pinError && (
              <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/35 rounded-xl px-3 py-2.5 text-center">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              disabled={pinChecking}
              className="w-full min-h-[48px] rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm cursor-pointer shadow-[0_10px_28px_rgba(212,175,55,0.22)] disabled:opacity-50"
            >
              {pinChecking ? 'Verifying...' : 'Unlock Counter Terminal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const billNum = Math.max(0, Number(billInput) || 0);
  const cardProgress =
    selectedCustomer && selectedCard
      ? selectedCustomer.cardProgress?.[selectedCard.id] || {
          stamps: 0,
          points: 0,
          redeemedCount: 0,
          couponUsed: false,
        }
      : null;
  const pendingForCard =
    selectedCustomer && selectedCard
      ? selectedCustomer.pendingRedemptions?.[selectedCard.id]
      : undefined;

  const estimatedPoints =
    selectedCard?.type === 'points'
      ? Math.floor((billNum / Math.max(1, selectedCard.spendUnit || 100)) * (selectedCard.pointsPerUnit || 10))
      : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Counter Bar */}
      <div className="royal-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1C180E] border border-[#D4AF37]/45 flex items-center justify-center text-[#F5D061]">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-royal text-lg sm:text-xl font-bold text-[#F8F5EE]">
              Staff Counter Terminal
            </h2>
            <p className="text-xs text-[#C5B358]/80">
              Scan guest QR codes, add stamps or points, and approve counter rewards
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gold-gradient text-[#09090B] cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            Scan Card QR
          </button>
          <button
            type="button"
            onClick={() => setUnlocked(false)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[#D4AF37]/30 text-[#C5B358] hover:text-[#F8F5EE] cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock
          </button>
        </div>
      </div>

      {/* Lookup + 6-Digit Code Bar */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 royal-card rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="staff-lookup" className="text-xs font-semibold text-[#C5B358]">
              Guest Lookup (Mobile, Name, or Member ID)
            </label>
            <button
              type="button"
              onClick={() => setShowWalkInForm((v) => !v)}
              className="text-xs font-semibold text-[#F5D061] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {showWalkInForm ? 'Cancel' : 'New Walk-In Guest'}
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#C5B358]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="staff-lookup"
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Search mobile number or Member ID..."
              className="royal-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          {showWalkInForm && (
            <form
              onSubmit={handleWalkInSubmit}
              className="rounded-xl bg-[#0D0D10] border border-[#D4AF37]/35 p-3.5 space-y-3"
            >
              <div className="text-xs font-semibold text-[#F5D061]">Register Walk-In Member</div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Guest Name"
                  className="royal-input rounded-lg px-3 py-2 text-xs min-h-[42px]"
                />
                <input
                  type="tel"
                  value={walkInMobile}
                  onChange={(e) => setWalkInMobile(e.target.value)}
                  placeholder="10-Digit Mobile"
                  className="royal-input rounded-lg px-3 py-2 text-xs font-mono tabular-nums min-h-[42px]"
                />
              </div>
              {walkInError && <p className="text-xs text-red-300">{walkInError}</p>}
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-gold-gradient text-[#09090B] text-xs font-bold cursor-pointer"
              >
                Create Loyalty Pass
              </button>
            </form>
          )}

          <div className="flex flex-wrap gap-2">
            {matchingCustomers.slice(0, 6).map((c) => {
              const isSelected = c.id === selectedCustomerId;
              const pendingCount = Object.keys(c.pendingRedemptions || {}).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomerId(c.id)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl text-left border text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#211B0F] border-[#F5D061] text-[#F8F5EE]'
                      : 'bg-[#0D0D10] border-[#D4AF37]/20 text-[#C5B358] hover:border-[#D4AF37]/50'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <span>{c.name}</span>
                    {pendingCount > 0 && (
                      <span className="text-[10px] font-mono text-amber-300">· Pending</span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums opacity-80">
                    {c.memberId} · {c.mobile}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6-Digit Verification Code Lookup */}
        <div className="lg:col-span-5 royal-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <label htmlFor="verify-6digit" className="text-xs font-semibold text-[#C5B358] block mb-1.5">
              Verify 6-Digit Redemption Code
            </label>
            <p className="text-xs text-[#F8F5EE]/65 mb-3">
              Enter the 6-digit code from the guest&apos;s Loyalty Card to approve their reward.
            </p>
            <form onSubmit={handleCodeVerify} className="flex gap-2">
              <input
                id="verify-6digit"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={codeLookup}
                onChange={(e) => setCodeLookup(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit code"
                className="royal-input flex-1 rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-widest tabular-nums min-h-[44px]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF37]/50 bg-[#1B170E] text-[#F5D061] text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
              >
                Verify
              </button>
            </form>
          </div>

          {customers.some((c) => Object.keys(c.pendingRedemptions || {}).length > 0) && (
            <div className="pt-2 border-t border-[#D4AF37]/15 space-y-1.5">
              <span className="text-[11px] font-semibold text-amber-300">Active Counter Codes:</span>
              <div className="flex flex-wrap gap-1.5">
                {customers.flatMap((c) =>
                  Object.values(c.pendingRedemptions || {}).map((p) => (
                    <button
                      key={`${c.id}-${p.cardId}`}
                      type="button"
                      onClick={() => {
                        setSelectedCustomerId(c.id);
                        setSelectedCardId(p.cardId);
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-400/40 text-[11px] font-mono text-amber-200 hover:border-amber-300 cursor-pointer"
                    >
                      {p.code} · {c.name.split(' ')[0]}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected Customer Card Action Terminal */}
      {selectedCustomer && selectedCard && cardProgress ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 royal-card rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D4AF37]/20">
              <div>
                <span className="text-[11px] font-mono text-[#F5D061] tabular-nums">
                  {selectedCustomer.memberId}
                </span>
                <h3 className="text-lg font-bold text-[#F8F5EE]">{selectedCustomer.name}</h3>
                <p className="text-xs text-[#C5B358]/80 font-mono tabular-nums">
                  {formatMobile(selectedCustomer.mobile)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5D061]">
                <Award className="w-3.5 h-3.5" />
                {resolveCustomerVipTier(
                  selectedCustomer,
                  activeCards.find((c) => c.type === 'vip')
                ).name}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-2.5">
                <div className="text-[11px] text-[#C5B358]/70">Visits</div>
                <div className="text-base font-bold text-[#F8F5EE] tabular-nums mt-0.5">
                  {selectedCustomer.totalVisits}
                </div>
              </div>
              <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-2.5">
                <div className="text-[11px] text-[#C5B358]/70">Spend</div>
                <div className="text-base font-bold text-[#F8F5EE] tabular-nums mt-0.5">
                  ₹{formatINR(selectedCustomer.totalSpend)}
                </div>
              </div>
              <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-2.5">
                <div className="text-[11px] text-[#C5B358]/70">Redeemed</div>
                <div className="text-base font-bold text-[#F5D061] tabular-nums mt-0.5">
                  {selectedCustomer.totalRewardsRedeemed}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#C5B358]">Select Card to Update</div>
              <div className="space-y-2">
                {activeCards.map((c) => {
                  const p = selectedCustomer.cardProgress?.[c.id] || {
                    stamps: 0,
                    points: 0,
                    redeemedCount: 0,
                    couponUsed: false,
                  };
                  const hasPending = Boolean(selectedCustomer.pendingRedemptions?.[c.id]);
                  const active = c.id === selectedCard.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCardId(c.id)}
                      className={`w-full min-h-[48px] rounded-xl px-3.5 py-2.5 border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#211B0F] border-[#F5D061] text-[#F8F5EE]'
                          : 'bg-[#0D0D10] border-[#D4AF37]/20 text-[#C5B358] hover:border-[#D4AF37]/45'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate flex items-center gap-1.5">
                          <span>{c.title}</span>
                          {hasPending && (
                            <span className="text-[10px] font-mono text-amber-300">· Code Ready</span>
                          )}
                        </div>
                        <div className="text-[11px] opacity-75 capitalize">{c.type} card</div>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#F5D061] tabular-nums shrink-0">
                        {c.type === 'stamp' && `${p.stamps}/${c.totalStamps || 10}`}
                        {c.type === 'points' && `${formatINR(p.points)} pts`}
                        {c.type === 'vip' &&
                          `${resolveCustomerVipTier(selectedCustomer, c).discountPercent}% off`}
                        {c.type === 'coupon' && (p.couponUsed ? 'Used' : 'Ready')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 royal-card rounded-2xl p-5 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D4AF37]/20">
              <div>
                <h4 className="font-royal text-xl font-bold text-gold-gradient">
                  {selectedCard.title}
                </h4>
                <p className="text-xs text-[#F8F5EE]/70 mt-0.5">{selectedCard.rewardDescription}</p>
              </div>
              <span className="text-xs font-semibold capitalize text-[#F5D061]">
                {selectedCard.type}
              </span>
            </div>

            {pendingForCard && (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Gift className="w-4 h-4" />
                    Redemption Request · Code {pendingForCard.code}
                  </div>
                  <div className="text-sm font-semibold text-[#F8F5EE] mt-1">
                    {pendingForCard.rewardLabel}
                    {pendingForCard.pointsCost ? ` (${pendingForCard.pointsCost} pts)` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onApproveRedemption(
                      selectedCustomer.id,
                      selectedCard,
                      pendingForCard.rewardLabel,
                      pendingForCard.pointsCost,
                      pendingForCard.code
                    )
                  }
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-xs inline-flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve Redemption
                </button>
              </div>
            )}

            <div>
              <label htmlFor="counter-bill-input" className="block text-xs font-medium text-[#C5B358] mb-1.5">
                Bill Amount (₹)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="counter-bill-input"
                  type="number"
                  min={0}
                  value={billInput}
                  onChange={(e) => setBillInput(e.target.value)}
                  className="royal-input w-40 rounded-xl px-4 py-2.5 text-base font-mono font-bold tabular-nums min-h-[46px]"
                />
                {[250, 500, 1000, 1500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBillInput(String(preset))}
                    className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#0D0D10] border border-[#D4AF37]/25 hover:border-[#D4AF37] text-xs font-mono text-[#F5D061] cursor-pointer tabular-nums"
                  >
                    ₹{preset}
                  </button>
                ))}
              </div>
            </div>

            {selectedCard.type === 'stamp' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-4 flex items-center justify-between">
                  <span className="text-xs text-[#C5B358]">Current Stamp Progress</span>
                  <span className="text-xl font-bold font-mono text-[#F5D061] tabular-nums">
                    {cardProgress.stamps} / {selectedCard.totalStamps || 10}
                  </span>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onAddStamp(selectedCustomer.id, selectedCard, billNum)}
                    className="min-h-[48px] flex-1 px-5 py-3 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    +1 Stamp
                  </button>

                  {cardProgress.stamps >= (selectedCard.totalStamps || 10) && !pendingForCard && (
                    <button
                      type="button"
                      onClick={() =>
                        onApproveRedemption(
                          selectedCustomer.id,
                          selectedCard,
                          selectedCard.rewardDescription
                        )
                      }
                      className="min-h-[48px] flex-1 px-5 py-3 rounded-xl border border-emerald-400/50 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-200 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      Approve Redemption
                    </button>
                  )}
                </div>
              </div>
            )}

            {selectedCard.type === 'points' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[#C5B358] block">Current Points Balance</span>
                    <span className="text-2xl font-bold text-gold-gradient tabular-nums">
                      {formatINR(cardProgress.points)} pts
                    </span>
                  </div>
                  <div className="text-right text-xs text-[#C5B358]">
                    <span className="block">
                      +{selectedCard.pointsPerUnit || 10} pts / ₹{selectedCard.spendUnit || 100}
                    </span>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      Bill ₹{formatINR(billNum)} = +{estimatedPoints} pts
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={estimatedPoints <= 0}
                  onClick={() => onAddPoints(selectedCustomer.id, selectedCard, billNum)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  <Sparkles className="w-4 h-4" />
                  +Add {estimatedPoints} Points (Bill ₹{formatINR(billNum)})
                </button>

                {(selectedCard.catalogItems || []).length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="text-xs font-semibold text-[#C5B358]">Catalog Redemptions</div>
                    <div className="grid gap-2">
                      {(selectedCard.catalogItems || []).map((item) => {
                        const canRedeem = cardProgress.points >= item.pointsCost;
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl bg-[#0D0D10] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-[#F8F5EE]">{item.title}</div>
                              <div className="text-[11px] font-mono text-[#F5D061] tabular-nums">
                                {item.pointsCost} pts
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canRedeem}
                              onClick={() =>
                                onApproveRedemption(
                                  selectedCustomer.id,
                                  selectedCard,
                                  item.title,
                                  item.pointsCost
                                )
                              }
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 font-semibold disabled:opacity-35 cursor-pointer"
                            >
                              Redeem
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedCard.type === 'vip' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[#C5B358] block">Current VIP Tier</span>
                    <span className="font-royal text-lg font-bold text-[#F8F5EE] inline-flex items-center gap-1.5 mt-0.5">
                      <ShieldCheck className="w-4 h-4 text-[#F5D061]" />
                      {resolveCustomerVipTier(selectedCustomer, selectedCard).name}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-[#F5D061] tabular-nums">
                      {resolveCustomerVipTier(selectedCustomer, selectedCard).discountPercent}% OFF
                    </span>
                    <span className="block text-[11px] text-[#C5B358]/70">Apply on invoice</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRecordVipVisit(selectedCustomer.id, selectedCard, billNum)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  Record VIP Visit &amp; Bill (₹{formatINR(billNum)})
                </button>
              </div>
            )}

            {selectedCard.type === 'coupon' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[#C5B358] block">Voucher Benefit</span>
                    <span className="text-base font-bold text-[#F8F5EE]">
                      {selectedCard.couponBenefit || selectedCard.title}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      cardProgress.couponUsed
                        ? 'bg-white/5 text-[#C5B358]/60'
                        : 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    {cardProgress.couponUsed ? 'Already Used' : 'Available'}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={cardProgress.couponUsed && Boolean(selectedCard.singleUse)}
                  onClick={() =>
                    onApproveRedemption(
                      selectedCustomer.id,
                      selectedCard,
                      selectedCard.couponBenefit || selectedCard.title
                    )
                  }
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  <Ticket className="w-4 h-4" />
                  Approve Coupon Redemption
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="royal-card rounded-2xl p-8 text-center text-sm text-[#C5B358]">
          Select or register a guest above to manage their loyalty cards.
        </div>
      )}

      {/* Counter Transaction Log */}
      <div className="royal-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-sm font-bold text-[#F8F5EE]">Recent Counter Activity</h3>
        </div>
        <div className="divide-y divide-white/5">
          {transactions.slice(0, 8).map((tx) => (
            <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-[#F8F5EE] truncate">
                  {tx.customerName}{' '}
                  <span className="font-mono text-[#C5B358]/70">· {tx.memberId}</span>
                </div>
                <div className="text-[11px] text-[#C5B358]/75 truncate">
                  {tx.cardTitle} · {tx.note || tx.action.replace('_', ' ')}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono font-bold text-[#F5D061] tabular-nums">
                  {tx.stampsDelta !== 0
                    ? `${tx.stampsDelta > 0 ? '+' : ''}${tx.stampsDelta} stamp`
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

      <QRScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanResult={handleQrOrLookupResult}
      />
    </div>
  );
}
