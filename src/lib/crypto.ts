import crypto from 'node:crypto';

function getNimHashSecret(): string {
  const secret = process.env.NIM_HASH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('NIM_HASH_SECRET belum dikonfigurasi (minimal 16 karakter).');
  }
  return secret;
}

function getVaultKey(): Buffer {
  const raw = process.env.VAULT_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error('VAULT_ENCRYPTION_KEY belum dikonfigurasi.');
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  const asBase64 = Buffer.from(raw, 'base64');
  if (asBase64.length === 32) {
    return asBase64;
  }
  return crypto.createHash('sha256').update(raw).digest();
}

export function normalizeNim(nim: string): string {
  return nim.replace(/\s+/g, '').trim();
}

/**
 * Deterministic HMAC-SHA256 hash so NIMs can be deduplicated and matched
 * against `active_students` without storing plaintext NIMs in public tables.
 */
export function hashNim(nim: string, secretOverride?: string): string {
  const normalized = normalizeNim(nim);
  const secret = secretOverride ?? getNimHashSecret();
  return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
}

export function encryptVaultValue(plainText: string, keyOverride?: Buffer): string {
  const key = keyOverride ?? getVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptVaultValue(payload: string, keyOverride?: Buffer): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error('Format data terenkripsi pada vault tidak valid.');
  }
  const key = keyOverride ?? getVaultKey();
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
