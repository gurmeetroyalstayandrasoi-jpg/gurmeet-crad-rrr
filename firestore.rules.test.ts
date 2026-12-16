/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Tests)
 * Run with Firebase Emulator Suite & @firebase/rules-unit-testing when testing locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated PII Scrape on Customer Document',
    operation: 'get',
    path: '/customers/9876543210',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Signed-In List Scrape on Customers',
    operation: 'list',
    path: '/customers',
    auth: { uid: 'guest_user_1', email: 'guest@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Email Verification Spoof Attack against Admin Rule',
    operation: 'get',
    path: '/settings/app_settings',
    auth: { uid: 'spoof_uid', email: 'prabhjotxxx1@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-Assigned Admin Escalation in /admins',
    operation: 'create',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      email: 'attacker@example.com',
      role: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection (Ghost Field) on Customer Create',
    operation: 'create',
    path: '/customers/9876543210',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      id: '9876543210',
      mobile: '9876543210',
      name: 'Guest',
      preferredItem: 'Coffee',
      tag: 'VIP',
      points: 0,
      totalPointsEarned: 0,
      totalPointsRedeemed: 0,
      totalSpent: 0,
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path ID Poisoning (Oversized Invalid Document ID)',
    operation: 'create',
    path: `/leads/${'A'.repeat(200)}`,
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      id: 'A'.repeat(200),
      customerName: 'Poison',
      phone: '9876543210',
      inquiryType: 'Room Stay',
      eventDate: '',
      guestCount: 2,
      estimatedAmount: 5000,
      followUpDate: '',
      stage: 'New Inquiry',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Mobile ID Mismatch / Pattern Bypass on Customer Create',
    operation: 'create',
    path: '/customers/9876543210',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      id: '9876543210',
      mobile: '12345',
      name: 'Mismatch',
      preferredItem: '',
      tag: 'New',
      points: 0,
      totalPointsEarned: 0,
      totalPointsRedeemed: 0,
      totalSpent: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Transaction Creation (Non-Existent Customer)',
    operation: 'create',
    path: '/transactions/tx_orphan_1',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      id: 'tx_orphan_1',
      customerId: '0000000000',
      customerName: 'Ghost',
      customerMobile: '0000000000',
      type: 'earn',
      billAmount: 500,
      points: 50,
      balanceAfter: 50,
      purpose: 'Dining',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Ledger Tampering (Transaction Update)',
    operation: 'update',
    path: '/transactions/tx_1',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: { points: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-Forged Timestamp Injection on Lead Create',
    operation: 'create',
    path: '/leads/lead_forged_time',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      id: 'lead_forged_time',
      customerName: 'Forged Time',
      phone: '9876543210',
      inquiryType: 'Party Hall',
      eventDate: '2026-12-25',
      guestCount: 50,
      estimatedAmount: 50000,
      followUpDate: '2026-12-20',
      stage: 'New Inquiry',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable createdAt Mutation on Customer Update',
    operation: 'update',
    path: '/customers/9876543210',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      createdAt: '2025-01-01T00:00:00.000Z',
      name: 'Mutated CreatedAt',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning (Negative Points & Oversized Notes String)',
    operation: 'update',
    path: '/customers/9876543210',
    auth: { uid: 'owner_uid', email: 'prabhjotxxx1@gmail.com', email_verified: true },
    payload: {
      points: -500,
      notes: 'X'.repeat(1500),
    },
    expected: 'PERMISSION_DENIED',
  },
];
