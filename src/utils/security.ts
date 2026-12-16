const ADMIN_HASH_KEY = 'grsr_admin_secret_hash_v1';
const STAFF_PIN_HASH_KEY = 'grsr_staff_pin_hash_v1';
const CREDENTIAL_SALT = 'grsr-royal-stay-rasoi-2026';

// SHA-256 hex digest of salted credentials (defaults: Admin 'Royal@2026', Staff PIN '1234')
const DEFAULT_ADMIN_SEED = 'Royal@2026';
const DEFAULT_STAFF_PIN_SEED = '1234';

async function sha256Hex(value: string): Promise<string> {
  const input = `${CREDENTIAL_SALT}:${value}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback FNV-1a deterministic digest if SubtleCrypto is unavailable
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv_${(hash >>> 0).toString(16)}`;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  let storedHash: string | null = null;
  try {
    storedHash = localStorage.getItem(ADMIN_HASH_KEY);
  } catch {
    storedHash = null;
  }

  const targetHash = storedHash || (await sha256Hex(DEFAULT_ADMIN_SEED));
  const candidateHash = await sha256Hex(trimmed);
  return constantTimeEquals(candidateHash, targetHash);
}

export async function updateAdminPassword(newPassword: string): Promise<void> {
  const trimmed = newPassword.trim();
  if (trimmed.length < 6) {
    throw new Error('Admin password must be at least 6 characters.');
  }
  const hash = await sha256Hex(trimmed);
  try {
    localStorage.setItem(ADMIN_HASH_KEY, hash);
  } catch {
    throw new Error('Unable to save new password in browser storage.');
  }
}

export async function verifyStaffPin(candidate: string): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!/^\d{4,6}$/.test(trimmed)) return false;

  let storedHash: string | null = null;
  try {
    storedHash = localStorage.getItem(STAFF_PIN_HASH_KEY);
  } catch {
    storedHash = null;
  }

  const targetHash = storedHash || (await sha256Hex(DEFAULT_STAFF_PIN_SEED));
  const candidateHash = await sha256Hex(trimmed);
  return constantTimeEquals(candidateHash, targetHash);
}

export async function updateStaffPin(newPin: string): Promise<void> {
  const trimmed = newPin.trim();
  if (!/^\d{4}$/.test(trimmed)) {
    throw new Error('Staff PIN must be exactly 4 digits.');
  }
  const hash = await sha256Hex(trimmed);
  try {
    localStorage.setItem(STAFF_PIN_HASH_KEY, hash);
  } catch {
    throw new Error('Unable to save Staff PIN in browser storage.');
  }
}
