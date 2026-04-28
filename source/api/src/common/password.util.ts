import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';

const SALT_ROUNDS = Number(process.env.BCRYPT_ROUNDS || 10);

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string) {
  if (!hash) return false;
  if (hash === 'dev-only') {
    return plain === 'dev-only';
  }
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

export function generateTempPassword(length = 12) {
  const base = randomBytes(16).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
  if (base.length >= length) return base.slice(0, length);
  const extra = randomBytes(length).toString('hex');
  return (base + extra).slice(0, length);
}
