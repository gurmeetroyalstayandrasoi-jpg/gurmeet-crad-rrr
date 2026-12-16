import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Info,
  QrCode,
  Shield,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLockScreen } from './components/AdminLockScreen';
import { AdminStudioView } from './components/AdminStudioView';
import { CounterQrHubView } from './components/CounterQrHubView';
import { CustomerWalletView } from './components/CustomerWalletView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RoyalCrest } from './components/RoyalCrest';
import { StaffCounterView } from './components/StaffCounterView';
import {
  generateMemberId,
  generateSixDigitCode,
  sanitizeMobile,
} from './data/defaults';
import {
  cloudStorage,
  loadActiveCustomerId,
  loadLocalCards,
  loadLocalCustomers,
  loadLocalMenuItems,
  loadLocalOffers,
  loadLocalProfile,
  loadLocalTransactions,
  saveActiveCustomerId,
  saveLocalCards,
  saveLocalCustomers,
  saveLocalMenuItems,
  saveLocalOffers,
  saveLocalProfile,
  saveLocalTransactions,
} from './services/storageService';
import {
  AppRole,
  BusinessProfile,
  Customer,
  CustomerScreen,
  LoyaltyCardConfig,
  MenuItem,
  Offer,
  ToastMessage,
  Transaction,
} from './types';

function AppContent() {
  const [role, setRole] = useState<AppRole>('customer');
  const [customerScreen, setCustomerScreen] = useState<CustomerScreen>('wallet');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);

  const [profile, setProfile] = useState<BusinessProfile>(() => loadLocalProfile());
  const [cards, setCards] = useState<LoyaltyCardConfig[]>(() => loadLocalCards());
  const [customers, setCustomers] = useState<Customer[]>(() => loadLocalCustomers());
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadLocalTransactions());
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => loadLocalMenuItems());
  const [offers, setOffers] = useState<Offer[]>(() => loadLocalOffers());
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(() =>
    loadActiveCustomerId()
  );

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  useEffect(() => {
    cloudStorage.fetchPublicHubData({
      onCards: setCards,
      onMenuItems: setMenuItems,
      onOffers: setOffers,
    });
  }, []);

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === activeCustomerId) || null,
    [customers, activeCustomerId]
  );

  const activeCardsCount = useMemo(() => cards.filter((c) => c.active).length, [cards]);

  const persistCustomers = useCallback((next: Customer[]) => {
    setCustomers(next);
    saveLocalCustomers(next);
  }, []);

  const persistTransactions = useCallback((next: Transaction[]) => {
    setTransactions(next);
    saveLocalTransactions(next);
  }, []);

  const handleRoleSwitch = (nextRole: AppRole) => {
    if (nextRole !== 'admin') {
      setIsAdminUnlocked(false);
    }
    setRole(nextRole);
  };

  const handleCustomerSignInOrRegister = useCallback(
    (name: string, mobileRaw: string): Customer => {
      const mobile = sanitizeMobile(mobileRaw);
      const existing = customers.find((c) => c.mobile === mobile);
      if (existing) {
        setActiveCustomerId(existing.id);
        saveActiveCustomerId(existing.id);
        pushToast('success', `Welcome back, ${existing.name}.`);
        return existing;
      }

      const now = new Date().toISOString();
      const created: Customer = {
        id: mobile,
        memberId: generateMemberId(mobile),
        name: name.trim() || 'Royal Guest',
        mobile,
        totalVisits: 0,
        totalSpend: 0,
        totalRewardsRedeemed: 0,
        cardProgress: {},
        pendingRedemptions: {},
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...customers];
      persistCustomers(next);
      setActiveCustomerId(created.id);
      saveActiveCustomerId(created.id);
      cloudStorage.createCustomer(created).catch(() => {});
      pushToast('success', `Loyalty pass activated (${created.memberId}).`);
      return created;
    },
    [customers, persistCustomers, pushToast]
  );

  const handleCustomerSignOut = useCallback(() => {
    setActiveCustomerId(null);
    saveActiveCustomerId(null);
  }, []);

  const handleRequestRedemption = useCallback(
    (card: LoyaltyCardConfig, rewardLabel: string, pointsCost?: number) => {
      if (!activeCustomer) return;
      const code = generateSixDigitCode();
      const now = new Date().toISOString();
      const updated: Customer = {
        ...activeCustomer,
        pendingRedemptions: {
          ...(activeCustomer.pendingRedemptions || {}),
          [card.id]: {
            code,
            cardId: card.id,
            rewardLabel,
            pointsCost,
            createdAt: now,
          },
        },
        updatedAt: now,
      };
      persistCustomers(customers.map((c) => (c.id === updated.id ? updated : c)));
      cloudStorage.updateCustomer(updated).catch(() => {});
      pushToast('success', `Verification code ${code} ready for counter approval.`);
    },
    [activeCustomer, customers, persistCustomers, pushToast]
  );

  const handleAddStamp = useCallback(
    (customerId: string, card: LoyaltyCardConfig, billAmount: number) => {
      const target = customers.find((c) => c.id === customerId);
      if (!target) return;

      const now = new Date().toISOString();
      const prevProg = target.cardProgress?.[card.id] || {
        stamps: 0,
        points: 0,
        redeemedCount: 0,
        couponUsed: false,
      };
      const maxStamps = card.totalStamps || 10;
      const nextStamps = Math.min(maxStamps, prevProg.stamps + 1);

      const updatedCustomer: Customer = {
        ...target,
        totalVisits: target.totalVisits + 1,
        totalSpend: target.totalSpend + Math.max(0, billAmount),
        cardProgress: {
          ...(target.cardProgress || {}),
          [card.id]: { ...prevProg, stamps: nextStamps },
        },
        updatedAt: now,
      };

      const tx: Transaction = {
        id: `tx_${Date.now()}`,
        customerId: target.id,
        customerName: target.name,
        memberId: target.memberId,
        cardId: card.id,
        cardTitle: card.title,
        action: 'stamp_added',
        stampsDelta: 1,
        pointsDelta: 0,
        billAmount: Math.max(0, billAmount),
        note: `${nextStamps}/${maxStamps} stamps collected`,
        createdAt: now,
      };

      persistCustomers(customers.map((c) => (c.id === target.id ? updatedCustomer : c)));
      persistTransactions([tx, ...transactions]);
      cloudStorage.updateCustomer(updatedCustomer).catch(() => {});
      cloudStorage.createTransaction(tx).catch(() => {});
      pushToast('success', `+1 Stamp added for ${target.name} (${nextStamps}/${maxStamps}).`);
    },
    [customers, persistCustomers, persistTransactions, pushToast, transactions]
  );

  const handleAddPoints = useCallback(
    (customerId: string, card: LoyaltyCardConfig, billAmount: number) => {
      const target = customers.find((c) => c.id === customerId);
      if (!target) return;

      const earned = Math.floor(
        (Math.max(0, billAmount) / Math.max(1, card.spendUnit || 100)) *
          (card.pointsPerUnit || 10)
      );
      if (earned <= 0) {
        pushToast('info', 'Bill amount is below the minimum spend to earn points.');
        return;
      }

      const now = new Date().toISOString();
      const prevProg = target.cardProgress?.[card.id] || {
        stamps: 0,
        points: 0,
        redeemedCount: 0,
        couponUsed: false,
      };

      const updatedCustomer: Customer = {
        ...target,
        totalVisits: target.totalVisits + 1,
        totalSpend: target.totalSpend + Math.max(0, billAmount),
        cardProgress: {
          ...(target.cardProgress || {}),
          [card.id]: { ...prevProg, points: prevProg.points + earned },
        },
        updatedAt: now,
      };

      const tx: Transaction = {
        id: `tx_${Date.now()}`,
        customerId: target.id,
        customerName: target.name,
        memberId: target.memberId,
        cardId: card.id,
        cardTitle: card.title,
        action: 'points_added',
        stampsDelta: 0,
        pointsDelta: earned,
        billAmount: Math.max(0, billAmount),
        note: `Bill ₹${billAmount} · +${earned} pts`,
        createdAt: now,
      };

      persistCustomers(customers.map((c) => (c.id === target.id ? updatedCustomer : c)));
      persistTransactions([tx, ...transactions]);
      cloudStorage.updateCustomer(updatedCustomer).catch(() => {});
      cloudStorage.createTransaction(tx).catch(() => {});
      pushToast('success', `+${earned} points credited to ${target.name}.`);
    },
    [customers, persistCustomers, persistTransactions, pushToast, transactions]
  );

  const handleRecordVipVisit = useCallback(
    (customerId: string, card: LoyaltyCardConfig, billAmount: number) => {
      const target = customers.find((c) => c.id === customerId);
      if (!target) return;

      const now = new Date().toISOString();
      const updatedCustomer: Customer = {
        ...target,
        totalVisits: target.totalVisits + 1,
        totalSpend: target.totalSpend + Math.max(0, billAmount),
        updatedAt: now,
      };

      const tx: Transaction = {
        id: `tx_${Date.now()}`,
        customerId: target.id,
        customerName: target.name,
        memberId: target.memberId,
        cardId: card.id,
        cardTitle: card.title,
        action: 'points_added',
        stampsDelta: 0,
        pointsDelta: 0,
        billAmount: Math.max(0, billAmount),
        note: `VIP visit logged (Bill ₹${billAmount})`,
        createdAt: now,
      };

      persistCustomers(customers.map((c) => (c.id === target.id ? updatedCustomer : c)));
      persistTransactions([tx, ...transactions]);
      cloudStorage.updateCustomer(updatedCustomer).catch(() => {});
      cloudStorage.createTransaction(tx).catch(() => {});
      pushToast('success', `VIP visit & ₹${billAmount} recorded for ${target.name}.`);
    },
    [customers, persistCustomers, persistTransactions, pushToast, transactions]
  );

  const handleApproveRedemption = useCallback(
    (
      customerId: string,
      card: LoyaltyCardConfig,
      rewardLabel: string,
      pointsCost?: number,
      verificationCode?: string
    ) => {
      const target = customers.find((c) => c.id === customerId);
      if (!target) return;

      const now = new Date().toISOString();
      const prevProg = target.cardProgress?.[card.id] || {
        stamps: 0,
        points: 0,
        redeemedCount: 0,
        couponUsed: false,
      };

      const nextProg = { ...prevProg, redeemedCount: prevProg.redeemedCount + 1 };
      let stampsDelta = 0;
      let pointsDelta = 0;

      if (card.type === 'stamp') {
        const cost = card.totalStamps || 10;
        stampsDelta = -Math.min(prevProg.stamps, cost);
        nextProg.stamps = Math.max(0, prevProg.stamps - cost);
      } else if (card.type === 'points' && pointsCost) {
        pointsDelta = -Math.min(prevProg.points, pointsCost);
        nextProg.points = Math.max(0, prevProg.points - pointsCost);
      } else if (card.type === 'coupon') {
        nextProg.couponUsed = true;
      }

      const nextPending = { ...(target.pendingRedemptions || {}) };
      delete nextPending[card.id];

      const updatedCustomer: Customer = {
        ...target,
        totalRewardsRedeemed: (target.totalRewardsRedeemed || 0) + 1,
        cardProgress: {
          ...(target.cardProgress || {}),
          [card.id]: nextProg,
        },
        pendingRedemptions: nextPending,
        updatedAt: now,
      };

      const tx: Transaction = {
        id: `tx_${Date.now()}`,
        customerId: target.id,
        customerName: target.name,
        memberId: target.memberId,
        cardId: card.id,
        cardTitle: card.title,
        action: card.type === 'coupon' ? 'coupon_redeemed' : 'reward_redeemed',
        stampsDelta,
        pointsDelta,
        billAmount: 0,
        note: `Approved: ${rewardLabel}${verificationCode ? ` (Code ${verificationCode})` : ''}`,
        createdAt: now,
      };

      persistCustomers(customers.map((c) => (c.id === target.id ? updatedCustomer : c)));
      persistTransactions([tx, ...transactions]);
      cloudStorage.updateCustomer(updatedCustomer).catch(() => {});
      cloudStorage.createTransaction(tx).catch(() => {});
      pushToast('success', `Reward approved for ${target.name}: ${rewardLabel}`);
    },
    [customers, persistCustomers, persistTransactions, pushToast, transactions]
  );

  const handleSaveProfile = (next: BusinessProfile) => {
    setProfile(next);
    saveLocalProfile(next);
    cloudStorage.saveProfile(next).catch(() => {});
    pushToast('success', 'Business settings updated.');
  };

  const handleSaveCard = (card: LoyaltyCardConfig) => {
    const exists = cards.some((c) => c.id === card.id);
    const next = exists
      ? cards.map((c) => (c.id === card.id ? card : c))
      : [card, ...cards];
    setCards(next);
    saveLocalCards(next);
    cloudStorage.saveCard(card).catch(() => {});
    pushToast('success', `Card "${card.title}" saved.`);
  };

  const handleDeleteCard = (cardId: string) => {
    const next = cards.filter((c) => c.id !== cardId);
    setCards(next);
    saveLocalCards(next);
    cloudStorage.deleteCard(cardId).catch(() => {});
    pushToast('info', 'Card removed.');
  };

  const handleUpdateCustomer = useCallback(
    (oldCustomerId: string, updated: Customer): { ok: boolean; error?: string } => {
      const mobileChanged = updated.id !== oldCustomerId;
      if (mobileChanged && customers.some((c) => c.id === updated.id)) {
        return {
          ok: false,
          error: 'Another customer already uses this mobile number.',
        };
      }

      const nextCustomers = customers.map((c) => (c.id === oldCustomerId ? updated : c));
      persistCustomers(nextCustomers);

      const hasMatchingTx = transactions.some((t) => t.customerId === oldCustomerId);
      if (hasMatchingTx) {
        const nextTransactions = transactions.map((t) =>
          t.customerId === oldCustomerId
            ? {
                ...t,
                customerId: updated.id,
                customerName: updated.name,
                memberId: updated.memberId,
              }
            : t
        );
        persistTransactions(nextTransactions);
      }

      if (activeCustomerId === oldCustomerId && mobileChanged) {
        setActiveCustomerId(updated.id);
        saveActiveCustomerId(updated.id);
      }

      if (mobileChanged) {
        cloudStorage.replaceCustomerMobile(oldCustomerId, updated).catch(() => {});
      } else {
        cloudStorage.updateCustomer(updated).catch(() => {});
      }

      pushToast('success', `Updated ${updated.name}.`);
      return { ok: true };
    },
    [
      activeCustomerId,
      customers,
      persistCustomers,
      persistTransactions,
      pushToast,
      transactions,
    ]
  );

  const handleDeleteCustomer = useCallback(
    (customerId: string) => {
      const associatedTxIds = transactions
        .filter((t) => t.customerId === customerId)
        .map((t) => t.id);

      persistCustomers(customers.filter((c) => c.id !== customerId));
      persistTransactions(transactions.filter((t) => t.customerId !== customerId));

      if (activeCustomerId === customerId) {
        setActiveCustomerId(null);
        saveActiveCustomerId(null);
      }

      cloudStorage.deleteCustomerAndTransactions(customerId, associatedTxIds).catch(() => {});
      pushToast('info', 'Customer and loyalty records permanently deleted.');
    },
    [activeCustomerId, customers, persistCustomers, persistTransactions, pushToast, transactions]
  );

  const handleSaveMenuItem = (item: MenuItem) => {
    const exists = menuItems.some((m) => m.id === item.id);
    const next = exists
      ? menuItems.map((m) => (m.id === item.id ? item : m))
      : [item, ...menuItems];
    setMenuItems(next);
    saveLocalMenuItems(next);
    cloudStorage.saveMenuItem(item).catch(() => {});
    pushToast('success', `Menu item "${item.name}" saved.`);
  };

  const handleDeleteMenuItem = (itemId: string) => {
    const next = menuItems.filter((m) => m.id !== itemId);
    setMenuItems(next);
    saveLocalMenuItems(next);
    cloudStorage.deleteMenuItem(itemId).catch(() => {});
    pushToast('info', 'Menu item deleted.');
  };

  const handleSaveOffer = (offer: Offer) => {
    const exists = offers.some((o) => o.id === offer.id);
    const next = exists
      ? offers.map((o) => (o.id === offer.id ? offer : o))
      : [offer, ...offers];
    setOffers(next);
    saveLocalOffers(next);
    cloudStorage.saveOffer(offer).catch(() => {});
    pushToast('success', 'Offer updated.');
  };

  const handleDeleteOffer = (offerId: string) => {
    const next = offers.filter((o) => o.id !== offerId);
    setOffers(next);
    saveLocalOffers(next);
    cloudStorage.deleteOffer(offerId).catch(() => {});
    pushToast('info', 'Offer removed.');
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F8F5EE] flex flex-col">
      {/* Sleek Brand Top Bar */}
      <header className="border-b border-[#D4AF37]/20 bg-[#0D0D10]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <RoyalCrest className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-royal text-base sm:text-lg font-bold text-gold-gradient truncate">
                {profile.businessName}
              </h1>
              <p className="text-xs text-[#C5B358]/80 truncate">{profile.tagline}</p>
            </div>
          </div>

          {role === 'customer' && (
            <div
              role="tablist"
              aria-label="Customer views"
              className="inline-flex self-start sm:self-auto rounded-xl bg-[#141417] border border-[#D4AF37]/30 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={customerScreen === 'wallet'}
                onClick={() => setCustomerScreen('wallet')}
                className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  customerScreen === 'wallet'
                    ? 'bg-gold-gradient text-[#09090B]'
                    : 'text-[#C5B358] hover:text-[#F8F5EE]'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                My Loyalty Cards
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={customerScreen === 'hub'}
                onClick={() => setCustomerScreen('hub')}
                className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  customerScreen === 'hub'
                    ? 'bg-gold-gradient text-[#09090B]'
                    : 'text-[#C5B358] hover:text-[#F8F5EE]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Menu &amp; Hub
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-6 sm:py-8">
        {role === 'customer' && customerScreen === 'wallet' && (
          <CustomerWalletView
            profile={profile}
            cards={cards}
            customer={activeCustomer}
            existingCustomers={customers}
            transactions={transactions}
            onSignInOrRegister={handleCustomerSignInOrRegister}
            onSignOut={handleCustomerSignOut}
            onRequestRedemption={handleRequestRedemption}
            onOpenHub={() => setCustomerScreen('hub')}
          />
        )}

        {role === 'customer' && customerScreen === 'hub' && (
          <CounterQrHubView
            profile={profile}
            customer={activeCustomer}
            activeCardsCount={activeCardsCount}
            menuItems={menuItems}
            offers={offers}
            onOpenWallet={() => setCustomerScreen('wallet')}
            onToast={pushToast}
          />
        )}

        {role === 'staff' && (
          <StaffCounterView
            cards={cards}
            customers={customers}
            transactions={transactions}
            onCreateWalkInCustomer={handleCustomerSignInOrRegister}
            onAddStamp={handleAddStamp}
            onAddPoints={handleAddPoints}
            onRecordVipVisit={handleRecordVipVisit}
            onApproveRedemption={handleApproveRedemption}
          />
        )}

        {role === 'admin' && !isAdminUnlocked && (
          <AdminLockScreen
            onUnlock={() => {
              setIsAdminUnlocked(true);
              pushToast('success', 'Admin Studio unlocked.');
            }}
          />
        )}

        {role === 'admin' && isAdminUnlocked && (
          <AdminStudioView
            profile={profile}
            cards={cards}
            customers={customers}
            transactions={transactions}
            menuItems={menuItems}
            offers={offers}
            onLockAdmin={() => {
              setIsAdminUnlocked(false);
              pushToast('info', 'Admin Studio locked.');
            }}
            onSaveProfile={handleSaveProfile}
            onSaveCard={handleSaveCard}
            onDeleteCard={handleDeleteCard}
            onUpdateCustomer={handleUpdateCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onSaveMenuItem={handleSaveMenuItem}
            onDeleteMenuItem={handleDeleteMenuItem}
            onSaveOffer={handleSaveOffer}
            onDeleteOffer={handleDeleteOffer}
            onToast={pushToast}
          />
        )}
      </main>

      {/* Clean Footer with Role Switcher */}
      <footer className="border-t border-[#D4AF37]/20 bg-[#0D0D10]/95 py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-[#C5B358]/75 text-center sm:text-left">
            <span className="font-semibold text-[#F5D061]">{profile.businessName}</span> ·{' '}
            {profile.location}
          </div>

          <nav
            aria-label="Portal access"
            className="inline-flex items-center rounded-xl bg-[#141417] border border-[#D4AF37]/30 p-1"
          >
            <button
              type="button"
              onClick={() => handleRoleSwitch('customer')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                role === 'customer'
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Customer
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('staff')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                role === 'staff'
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Staff Counter
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('admin')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                role === 'admin'
                  ? 'bg-gold-gradient text-[#09090B]'
                  : 'text-[#C5B358] hover:text-[#F8F5EE]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </button>
          </nav>
        </div>
      </footer>

      {/* Toast Notifications */}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-xs font-medium shadow-2xl border flex items-center gap-2.5 ${
              toast.type === 'success'
                ? 'bg-[#0F1E16]/95 border-emerald-500/45 text-emerald-200'
                : toast.type === 'error'
                  ? 'bg-[#210D10]/95 border-red-500/45 text-red-200'
                  : 'bg-[#17150F]/95 border-[#D4AF37]/45 text-[#F5D061]'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
