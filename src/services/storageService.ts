import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_CARDS,
  DEFAULT_DEMO_CUSTOMERS,
  DEFAULT_DEMO_TRANSACTIONS,
  DEFAULT_MENU_ITEMS,
  DEFAULT_OFFERS,
  generateMemberId,
  sanitizeMobile,
} from '../data/defaults';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BusinessProfile,
  Customer,
  LoyaltyCardConfig,
  MenuItem,
  Offer,
  Transaction,
} from '../types';

const LS_KEYS = {
  profile: 'grsr_studio_profile_v1',
  cards: 'grsr_studio_cards_v1',
  customers: 'grsr_studio_customers_v1',
  transactions: 'grsr_studio_transactions_v1',
  menuItems: 'grsr_studio_menu_v1',
  offers: 'grsr_studio_offers_v1',
  activeCustomerId: 'grsr_studio_active_customer_v1',
};

function toIso(value: unknown, fallback = new Date().toISOString()): string {
  if (!value) return fallback;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return fallback;
    }
  }
  if (typeof value === 'string') return value;
  return fallback;
}

function clamp(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

// LocalStorage persistence with pre-populated sample data on clean start
export function loadLocalProfile(): BusinessProfile {
  try {
    const raw = localStorage.getItem(LS_KEYS.profile);
    if (!raw) return DEFAULT_BUSINESS_PROFILE;
    return { ...DEFAULT_BUSINESS_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BUSINESS_PROFILE;
  }
}

export function saveLocalProfile(profile: BusinessProfile): void {
  try {
    localStorage.setItem(LS_KEYS.profile, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadLocalCards(): LoyaltyCardConfig[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.cards);
    if (!raw) return DEFAULT_CARDS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CARDS;
  } catch {
    return DEFAULT_CARDS;
  }
}

export function saveLocalCards(cards: LoyaltyCardConfig[]): void {
  try {
    localStorage.setItem(LS_KEYS.cards, JSON.stringify(cards));
  } catch {
    // ignore
  }
}

export function loadLocalCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.customers);
    if (!raw) return DEFAULT_DEMO_CUSTOMERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_DEMO_CUSTOMERS;
  } catch {
    return DEFAULT_DEMO_CUSTOMERS;
  }
}

export function saveLocalCustomers(customers: Customer[]): void {
  try {
    localStorage.setItem(LS_KEYS.customers, JSON.stringify(customers));
  } catch {
    // ignore
  }
}

export function loadLocalTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.transactions);
    if (!raw) return DEFAULT_DEMO_TRANSACTIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_DEMO_TRANSACTIONS;
  } catch {
    return DEFAULT_DEMO_TRANSACTIONS;
  }
}

export function saveLocalTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(LS_KEYS.transactions, JSON.stringify(transactions));
  } catch {
    // ignore
  }
}

export function loadLocalMenuItems(): MenuItem[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.menuItems);
    if (!raw) return DEFAULT_MENU_ITEMS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_MENU_ITEMS;
  } catch {
    return DEFAULT_MENU_ITEMS;
  }
}

export function saveLocalMenuItems(items: MenuItem[]): void {
  try {
    localStorage.setItem(LS_KEYS.menuItems, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadLocalOffers(): Offer[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.offers);
    if (!raw) return DEFAULT_OFFERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_OFFERS;
  } catch {
    return DEFAULT_OFFERS;
  }
}

export function saveLocalOffers(offers: Offer[]): void {
  try {
    localStorage.setItem(LS_KEYS.offers, JSON.stringify(offers));
  } catch {
    // ignore
  }
}

export function loadActiveCustomerId(): string | null {
  try {
    return localStorage.getItem(LS_KEYS.activeCustomerId);
  } catch {
    return null;
  }
}

export function saveActiveCustomerId(id: string | null): void {
  try {
    if (!id) localStorage.removeItem(LS_KEYS.activeCustomerId);
    else localStorage.setItem(LS_KEYS.activeCustomerId, id);
  } catch {
    // ignore
  }
}

// Payload Builders aligned strictly with firestore.rules
function buildProfilePayload(p: BusinessProfile) {
  return {
    businessName: clamp(p.businessName, 120),
    tagline: clamp(p.tagline, 160),
    location: clamp(p.location, 240),
    primaryPhone: clamp(p.primaryPhone, 15),
    secondaryPhone: clamp(p.secondaryPhone, 15),
    isOpen: Boolean(p.isOpen),
    wifiSsid: clamp(p.wifiSsid, 80),
    wifiPassword: clamp(p.wifiPassword, 80),
    googleReviewUrl: clamp(p.googleReviewUrl, 500),
    googleMapsUrl: clamp(p.googleMapsUrl, 500),
    staffPin: '0000',
    updatedAt: serverTimestamp(),
  };
}

function buildCardPayload(card: LoyaltyCardConfig) {
  const payload: Record<string, unknown> = {
    id: clamp(card.id, 128),
    type: card.type,
    title: clamp(card.title, 120),
    subtitle: clamp(card.subtitle, 160),
    rewardDescription: clamp(card.rewardDescription, 300),
    terms: clamp(card.terms, 500),
    theme: card.theme,
    active: Boolean(card.active),
    updatedAt: serverTimestamp(),
  };

  if (card.type === 'stamp') {
    payload.totalStamps = Math.min(30, Math.max(1, Number(card.totalStamps) || 10));
    payload.stampIcon = card.stampIcon || 'Crown';
  } else if (card.type === 'points') {
    payload.pointsPerUnit = Math.max(1, Number(card.pointsPerUnit) || 10);
    payload.spendUnit = Math.max(1, Number(card.spendUnit) || 100);
    payload.catalogItems = (card.catalogItems || []).slice(0, 20);
  } else if (card.type === 'vip') {
    payload.tiers = (card.tiers || []).slice(0, 10);
  } else if (card.type === 'coupon') {
    payload.couponBenefit = clamp(card.couponBenefit, 160);
    payload.expiryDate = clamp(card.expiryDate, 20);
    payload.singleUse = Boolean(card.singleUse);
  }

  return payload;
}

function buildCustomerCreatePayload(c: Customer) {
  return {
    id: sanitizeMobile(c.id),
    memberId: c.memberId || generateMemberId(c.mobile),
    name: clamp(c.name || 'Guest', 120),
    mobile: sanitizeMobile(c.mobile),
    totalVisits: Math.max(0, Number(c.totalVisits) || 0),
    totalSpend: Math.max(0, Number(c.totalSpend) || 0),
    totalRewardsRedeemed: Math.max(0, Number(c.totalRewardsRedeemed) || 0),
    cardProgress: c.cardProgress || {},
    pendingRedemptions: c.pendingRedemptions || {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildTransactionPayload(tx: Transaction) {
  return {
    id: clamp(tx.id, 128),
    customerId: sanitizeMobile(tx.customerId),
    customerName: clamp(tx.customerName || 'Guest', 120),
    memberId: clamp(tx.memberId, 24),
    cardId: clamp(tx.cardId, 128),
    cardTitle: clamp(tx.cardTitle, 120),
    action: tx.action,
    stampsDelta: Number(tx.stampsDelta) || 0,
    pointsDelta: Number(tx.pointsDelta) || 0,
    billAmount: Math.max(0, Number(tx.billAmount) || 0),
    note: clamp(tx.note, 300),
    createdAt: serverTimestamp(),
  };
}

function buildMenuItemPayload(item: MenuItem) {
  return {
    id: clamp(item.id, 128),
    name: clamp(item.name, 120),
    category: item.category,
    price: Math.max(0, Number(item.price) || 0),
    description: clamp(item.description, 300),
    isBestseller: Boolean(item.isBestseller),
    available: Boolean(item.available),
    updatedAt: serverTimestamp(),
  };
}

function buildOfferPayload(offer: Offer) {
  return {
    id: clamp(offer.id, 128),
    title: clamp(offer.title, 140),
    subtitle: clamp(offer.subtitle, 300),
    badge: clamp(offer.badge, 40),
    active: Boolean(offer.active),
    updatedAt: serverTimestamp(),
  };
}

interface AdminSyncCallbacks {
  onProfile: (profile: BusinessProfile) => void;
  onCards: (cards: LoyaltyCardConfig[]) => void;
  onCustomers: (customers: Customer[]) => void;
  onTransactions: (transactions: Transaction[]) => void;
  onMenuItems: (items: MenuItem[]) => void;
  onOffers: (offers: Offer[]) => void;
  onError: (msg: string) => void;
}

class CloudStorageManager {
  private unsubs: Unsubscribe[] = [];
  private connected = false;

  public isConnected(): boolean {
    return this.connected;
  }

  public disconnect(): void {
    this.unsubs.forEach((u) => {
      try {
        u();
      } catch {
        // ignore
      }
    });
    this.unsubs = [];
    this.connected = false;
  }

  public async fetchPublicHubData(callbacks: {
    onCards: (cards: LoyaltyCardConfig[]) => void;
    onMenuItems: (items: MenuItem[]) => void;
    onOffers: (offers: Offer[]) => void;
  }): Promise<void> {
    try {
      const [cardsSnap, menuSnap, offersSnap] = await Promise.all([
        getDocs(query(collection(db, 'cards'), where('active', '==', true), limit(50))),
        getDocs(query(collection(db, 'menu_items'), where('available', '==', true), limit(100))),
        getDocs(query(collection(db, 'offers'), where('active', '==', true), limit(25))),
      ]);

      if (!cardsSnap.empty) {
        const list = cardsSnap.docs.map((d) => ({
          ...(d.data() as LoyaltyCardConfig),
          id: d.id,
          updatedAt: toIso(d.data().updatedAt),
        }));
        saveLocalCards(list);
        callbacks.onCards(list);
      }

      if (!menuSnap.empty) {
        const list = menuSnap.docs.map((d) => ({
          ...(d.data() as MenuItem),
          id: d.id,
          updatedAt: toIso(d.data().updatedAt),
        }));
        saveLocalMenuItems(list);
        callbacks.onMenuItems(list);
      }

      if (!offersSnap.empty) {
        const list = offersSnap.docs.map((d) => ({
          ...(d.data() as Offer),
          id: d.id,
          updatedAt: toIso(d.data().updatedAt),
        }));
        saveLocalOffers(list);
        callbacks.onOffers(list);
      }
    } catch {
      // Seamless LocalStorage fallback when offline/unseeded
    }
  }

  public async connectAdmin(callbacks: AdminSyncCallbacks): Promise<{ ok: boolean; error?: string }> {
    this.disconnect();
    try {
      await Promise.race([
        getDocs(query(collection(db, 'customers'), limit(1))),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Firestore connection timed out.')), 8000)
        ),
      ]);

      this.connected = true;

      const uProfile = onSnapshot(doc(db, 'business_profile', 'default'), (snap) => {
        if (snap.exists()) {
          const merged = {
            ...DEFAULT_BUSINESS_PROFILE,
            ...(snap.data() as Partial<BusinessProfile>),
            updatedAt: toIso(snap.data().updatedAt),
          };
          saveLocalProfile(merged);
          callbacks.onProfile(merged);
        }
      });

      const uCards = onSnapshot(query(collection(db, 'cards'), limit(100)), (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({
            ...(d.data() as LoyaltyCardConfig),
            id: d.id,
            updatedAt: toIso(d.data().updatedAt),
          }));
          saveLocalCards(list);
          callbacks.onCards(list);
        }
      });

      const uCustomers = onSnapshot(
        query(collection(db, 'customers'), limit(300)),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                memberId: String(raw.memberId || generateMemberId(d.id)),
                name: String(raw.name || 'Guest'),
                mobile: sanitizeMobile(String(raw.mobile || d.id)),
                totalVisits: Number(raw.totalVisits) || 0,
                totalSpend: Number(raw.totalSpend) || 0,
                totalRewardsRedeemed: Number(raw.totalRewardsRedeemed) || 0,
                cardProgress: (raw.cardProgress as Customer['cardProgress']) || {},
                pendingRedemptions: (raw.pendingRedemptions as Customer['pendingRedemptions']) || {},
                createdAt: toIso(raw.createdAt),
                updatedAt: toIso(raw.updatedAt),
              } satisfies Customer;
            });
            saveLocalCustomers(list);
            callbacks.onCustomers(list);
          }
        },
        (err) => {
          callbacks.onError(`Firestore customers sync error: ${err.message}`);
        }
      );

      const uTx = onSnapshot(query(collection(db, 'transactions'), limit(300)), (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({
              ...(d.data() as Transaction),
              id: d.id,
              createdAt: toIso(d.data().createdAt),
            }))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          saveLocalTransactions(list);
          callbacks.onTransactions(list);
        }
      });

      const uMenu = onSnapshot(query(collection(db, 'menu_items'), limit(150)), (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({
            ...(d.data() as MenuItem),
            id: d.id,
            updatedAt: toIso(d.data().updatedAt),
          }));
          saveLocalMenuItems(list);
          callbacks.onMenuItems(list);
        }
      });

      const uOffers = onSnapshot(query(collection(db, 'offers'), limit(50)), (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({
            ...(d.data() as Offer),
            id: d.id,
            updatedAt: toIso(d.data().updatedAt),
          }));
          saveLocalOffers(list);
          callbacks.onOffers(list);
        }
      });

      this.unsubs = [uProfile, uCards, uCustomers, uTx, uMenu, uOffers];
      return { ok: true };
    } catch (err) {
      this.disconnect();
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to connect to Firestore.',
      };
    }
  }

  public async saveProfile(profile: BusinessProfile): Promise<void> {
    if (!this.connected) return;
    try {
      await setDoc(doc(db, 'business_profile', 'default'), buildProfilePayload(profile));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'business_profile/default');
    }
  }

  public async saveCard(card: LoyaltyCardConfig): Promise<void> {
    if (!this.connected) return;
    try {
      await setDoc(doc(db, 'cards', card.id), buildCardPayload(card));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cards/${card.id}`);
    }
  }

  public async deleteCard(cardId: string): Promise<void> {
    if (!this.connected) return;
    try {
      await deleteDoc(doc(db, 'cards', cardId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cards/${cardId}`);
    }
  }

  public async createCustomer(customer: Customer): Promise<void> {
    if (!this.connected) return;
    try {
      await setDoc(doc(db, 'customers', customer.id), buildCustomerCreatePayload(customer));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `customers/${customer.id}`);
    }
  }

  public async updateCustomer(customer: Customer): Promise<void> {
    try {
      await updateDoc(doc(db, 'customers', customer.id), {
        name: clamp(customer.name, 120),
        totalVisits: Math.max(0, Number(customer.totalVisits) || 0),
        totalSpend: Math.max(0, Number(customer.totalSpend) || 0),
        totalRewardsRedeemed: Math.max(0, Number(customer.totalRewardsRedeemed) || 0),
        cardProgress: customer.cardProgress || {},
        pendingRedemptions: customer.pendingRedemptions || {},
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (this.connected) {
        handleFirestoreError(err, OperationType.UPDATE, `customers/${customer.id}`);
      }
    }
  }

  public async replaceCustomerMobile(
    oldCustomerId: string,
    updatedCustomer: Customer
  ): Promise<void> {
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'customers', updatedCustomer.id), buildCustomerCreatePayload(updatedCustomer));
      batch.delete(doc(db, 'customers', oldCustomerId));
      await batch.commit();
    } catch (err) {
      if (this.connected) {
        handleFirestoreError(err, OperationType.WRITE, `customers/${updatedCustomer.id}`);
      }
    }
  }

  public async deleteCustomerAndTransactions(
    customerId: string,
    knownTxIds: string[] = []
  ): Promise<void> {
    try {
      const txIds = new Set<string>(knownTxIds);
      try {
        const txSnap = await getDocs(
          query(collection(db, 'transactions'), where('customerId', '==', customerId), limit(300))
        );
        txSnap.docs.forEach((d) => txIds.add(d.id));
      } catch {
        // Proceed with knownTxIds + customer deletion if query isn't permitted
      }

      const batch = writeBatch(db);
      batch.delete(doc(db, 'customers', customerId));
      Array.from(txIds)
        .slice(0, 450)
        .forEach((txId) => {
          batch.delete(doc(db, 'transactions', txId));
        });
      await batch.commit();
    } catch (err) {
      if (this.connected) {
        handleFirestoreError(err, OperationType.DELETE, `customers/${customerId}`);
      }
    }
  }

  public async createTransaction(tx: Transaction): Promise<void> {
    if (!this.connected) return;
    try {
      await setDoc(doc(db, 'transactions', tx.id), buildTransactionPayload(tx));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `transactions/${tx.id}`);
    }
  }

  public async saveMenuItem(item: MenuItem): Promise<void> {
    if (!this.connected) return;
    try {
      await setDoc(doc(db, 'menu_items', item.id), buildMenuItemPayload(item));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `menu_items/${item.id}`);
    }
  }

  public async deleteMenuItem(itemId: string): Promise<void> {
    if (!this.connected) return;
    try {
      await deleteDoc(doc(db, 'menu_items', itemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `menu_items/${itemId}`);
    }
  }

  public async saveOffer(offer: Offer): Promise<void> {
    if (!this.connected) return;
    try {
      await setDoc(doc(db, 'offers', offer.id), buildOfferPayload(offer));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `offers/${offer.id}`);
    }
  }

  public async deleteOffer(offerId: string): Promise<void> {
    if (!this.connected) return;
    try {
      await deleteDoc(doc(db, 'offers', offerId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `offers/${offerId}`);
    }
  }

  public async syncAllLocalToCloud(payload: {
    profile: BusinessProfile;
    cards: LoyaltyCardConfig[];
    customers: Customer[];
    transactions: Transaction[];
    menuItems: MenuItem[];
    offers: Offer[];
  }): Promise<void> {
    if (!this.connected) return;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'business_profile', 'default'), buildProfilePayload(payload.profile));
      for (const card of payload.cards) {
        batch.set(doc(db, 'cards', card.id), buildCardPayload(card));
      }
      for (const item of payload.menuItems) {
        batch.set(doc(db, 'menu_items', item.id), buildMenuItemPayload(item));
      }
      for (const offer of payload.offers) {
        batch.set(doc(db, 'offers', offer.id), buildOfferPayload(offer));
      }
      await batch.commit();

      for (const c of payload.customers) {
        await setDoc(doc(db, 'customers', c.id), buildCustomerCreatePayload(c));
      }
      const txBatch = writeBatch(db);
      for (const tx of payload.transactions.slice(0, 200)) {
        txBatch.set(doc(db, 'transactions', tx.id), buildTransactionPayload(tx));
      }
      await txBatch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'syncAllLocalToCloud');
    }
  }
}

export const cloudStorage = new CloudStorageManager();
