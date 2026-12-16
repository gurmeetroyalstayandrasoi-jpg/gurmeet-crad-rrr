# Security Specification — Gurmeet Royal Stay & Rasoi CRM & Loyalty Portal

## 1. Data Invariants & Master Source of Truth

1. **Master Authority (`isAdmin`)**: All CRM collections (`customers`, `transactions`, `leads`, `settings`, `admins`) contain sensitive guest PII (mobile numbers, birthdays, anniversaries, billing history, staff notes) or privileged counter configuration (`adminPassword`). Access is strictly gated on a verified Firebase Auth identity (`request.auth != null && request.auth.token.email_verified == true`) that either matches the bootstrapped owner email (`prabhjotxxx1@gmail.com`) or exists in `/admins/{request.auth.uid}`.
2. **Customer Integrity**: Every `/customers/{customerId}` document MUST use a 10-digit numeric string as both `customerId`, `id`, and `mobile` (`^[0-9]{10}$`), with non-negative numeric counters (`points >= 0`, `totalPointsEarned >= 0`, `totalPointsRedeemed >= 0`, `totalSpent >= 0`), bounded string lengths, allowed tag enum, and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. **Transaction Referential & Temporal Integrity**: Every `/transactions/{transactionId}` document MUST reference an existing parent `/customers/{customerId}` via `exists(...)`, use immutable server timestamps (`date == request.time`, `createdAt == request.time`), and NEVER permit updates once written (append-only ledger).
4. **Lead Pipeline Integrity**: Every `/leads/{leadId}` document enforces valid 10-digit `phone`, bounded strings, valid `inquiryType` and `stage` enums, `guestCount >= 1`, `estimatedAmount >= 0`, immutable `createdAt`, and server `updatedAt == request.time`.
5. **Settings Singleton Integrity**: `/settings/{settingId}` is strictly restricted to `settingId == 'app_settings'`, admin-only read/write, bounded positive numeric loyalty parameters, and bounded WhatsApp template lengths.
6. **Zero Unauthenticated / Non-Admin PII Access**: No collection allows unauthenticated reads, blanket `isSignedIn()` reads, or client-delegated list filtering.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Class | Target Path & Operation | Adversarial Payload / Context | Expected Result |
|---|---|---|---|---|
| 1 | **Unauthenticated PII Scrape** | `GET /customers/9876543210` | `auth: null` | `PERMISSION_DENIED` |
| 2 | **Non-Admin Signed-In List Scrape** | `LIST /customers` | `auth: { uid: 'guest1', email: 'other@example.com', email_verified: true }` | `PERMISSION_DENIED` |
| 3 | **Email Verification Spoof** | `GET /settings/app_settings` | `auth: { uid: 'spoof', email: 'prabhjotxxx1@gmail.com', email_verified: false }` | `PERMISSION_DENIED` |
| 4 | **Self-Assigned Admin Escalation** | `CREATE /admins/attackerUid` | `auth: { uid: 'attackerUid', email: 'a@b.com', email_verified: true }`, `{ uid: 'attackerUid', role: 'admin' }` | `PERMISSION_DENIED` |
| 5 | **Shadow Field Injection (Ghost Field)** | `CREATE /customers/9876543210` (as Admin) | Valid customer + `{ isVerified: true, secretBackdoor: 'x' }` | `PERMISSION_DENIED` |
| 6 | **Path ID Poisoning (1.5KB Junk ID)** | `CREATE /leads/<1500-char-id>` (as Admin) | Valid lead body under oversized/invalid ID | `PERMISSION_DENIED` |
| 7 | **Mobile ID Mismatch / Format Bypass** | `CREATE /customers/9876543210` (as Admin) | `{ id: '123', mobile: '9999999999', ... }` | `PERMISSION_DENIED` |
| 8 | **Orphaned Transaction Injection** | `CREATE /transactions/tx_orphan` (as Admin) | `{ customerId: '0000000000', ... }` where customer doc does not exist | `PERMISSION_DENIED` |
| 9 | **Immutable Ledger Tampering** | `UPDATE /transactions/tx_1` (as Admin) | `{ points: 999999 }` | `PERMISSION_DENIED` |
| 10 | **Client-Forged Timestamp** | `CREATE /leads/lead_1` (as Admin) | `{ createdAt: Timestamp(2020-01-01), updatedAt: Timestamp(2020-01-01), ... }` | `PERMISSION_DENIED` |
| 11 | **Immutable `createdAt` Mutation** | `UPDATE /customers/9876543210` (as Admin) | `{ createdAt: request.time, name: 'Edited', updatedAt: request.time }` | `PERMISSION_DENIED` |
| 12 | **Value Poisoning & Denial-of-Wallet String** | `UPDATE /customers/9876543210` (as Admin) | `{ points: -500, notes: '<2000-char-string>', updatedAt: request.time }` | `PERMISSION_DENIED` |
