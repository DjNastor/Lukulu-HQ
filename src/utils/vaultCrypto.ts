const PBKDF2_ITERATIONS = 120_000;
const ENVELOPE_PREFIX = 'lukulu-vault-enc-v1:';
const LOCAL_VAULT_KEY_STORAGE = 'lukulu_vault_local_device_key_v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getOrCreateDeviceKey(): Promise<CryptoKey> {
  let rawB64 = localStorage.getItem(LOCAL_VAULT_KEY_STORAGE);
  let rawBytes: Uint8Array;
  if (rawB64) {
    rawBytes = fromBase64(rawB64);
  } else {
    rawBytes = crypto.getRandomValues(new Uint8Array(32));
    localStorage.setItem(LOCAL_VAULT_KEY_STORAGE, toBase64(rawBytes));
  }
  return crypto.subtle.importKey('raw', rawBytes.buffer as ArrayBuffer, 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
}

async function deriveKeyFromPassphrase(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function sha256Hex(value: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(value));
  return toHex(new Uint8Array(digest));
}

export async function hashPasscode(passcode: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return `pbkdf2:${PBKDF2_ITERATIONS}:${toBase64(salt)}:${toBase64(new Uint8Array(bits))}`;
}

export async function verifyPasscode(passcode: string, storedHash: string): Promise<boolean> {
  if (!storedHash.startsWith('pbkdf2:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 4) return false;
  const iterations = Number(parts[1]);
  const salt = fromBase64(parts[2]);
  const expected = fromBase64(parts[3]);
  if (!Number.isFinite(iterations) || iterations < 1000) return false;

  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt.buffer as ArrayBuffer,
        iterations,
        hash: 'SHA-256',
      },
      baseKey,
      256
    )
  );
  if (bits.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) {
    diff |= bits[i] ^ expected[i];
  }
  return diff === 0;
}

export async function encryptLocalSecret(plainText: string): Promise<string> {
  if (!plainText) return '';
  const key = await getOrCreateDeviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plainText))
  );
  return `gcm:${toBase64(iv)}:${toBase64(ct)}`;
}

export async function decryptLocalSecret(encrypted: string): Promise<string | null> {
  if (!encrypted) return '';
  if (!encrypted.startsWith('gcm:')) return null;
  try {
    const [, ivB64, ctB64] = encrypted.split(':');
    if (!ivB64 || !ctB64) return null;
    const key = await getOrCreateDeviceKey();
    const iv = fromBase64(ivB64);
    const ct = fromBase64(ctB64);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      ct.buffer as ArrayBuffer
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

export async function encryptBackupEnvelope(jsonPayload: string, passphrase: string): Promise<string> {
  if (passphrase.length < 8) {
    throw new Error('Backup passphrase must be at least 8 characters.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKeyFromPassphrase(passphrase, salt);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(jsonPayload)
    )
  );
  return `${ENVELOPE_PREFIX}${toBase64(salt)}:${toBase64(iv)}:${toBase64(ct)}`;
}

export async function decryptBackupEnvelope(envelope: string, passphrase: string): Promise<string> {
  const trimmed = envelope.trim();
  if (!trimmed.startsWith(ENVELOPE_PREFIX)) {
    throw new Error('Invalid .lvault backup format.');
  }
  const rest = trimmed.slice(ENVELOPE_PREFIX.length);
  const [saltB64, ivB64, ctB64] = rest.split(':');
  if (!saltB64 || !ivB64 || !ctB64) {
    throw new Error('Corrupted .lvault backup envelope.');
  }
  const salt = fromBase64(saltB64);
  const iv = fromBase64(ivB64);
  const ct = fromBase64(ctB64);
  const key = await deriveKeyFromPassphrase(passphrase, salt);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    ct.buffer as ArrayBuffer
  );
  return new TextDecoder().decode(plain);
}

export async function computePasswordFingerprint(password: string): Promise<string> {
  if (!password) return '';
  return (await sha256Hex(`lukulu-fp-v1:${password}`)).slice(0, 24);
}

export function evaluatePasswordStrength(password: string): 'Unset' | 'Weak' | 'Moderate' | 'Strong' {
  if (!password) return 'Unset';
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  if (score >= 5) return 'Strong';
  if (score >= 3) return 'Moderate';
  return 'Weak';
}

export function generateStrongPassword(length = 18): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()-_=+';
  const all = upper + lower + digits + symbols;
  const random = crypto.getRandomValues(new Uint32Array(length));
  const chars: string[] = [
    upper[random[0] % upper.length],
    lower[random[1] % lower.length],
    digits[random[2] % digits.length],
    symbols[random[3] % symbols.length],
  ];
  for (let i = 4; i < length; i++) {
    chars.push(all[random[i] % all.length]);
  }
  // Fisher-Yates shuffle
  const shuf = crypto.getRandomValues(new Uint32Array(length));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuf[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

export function maskSecret(hasValue: boolean): string {
  return hasValue ? '••••••••••••' : 'Not saved';
}

export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email || '—';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}
