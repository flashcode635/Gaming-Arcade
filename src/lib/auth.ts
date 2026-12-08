import { scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { compare, hash } from 'bcryptjs';

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 6;
const BCRYPT_COST = 12;
const BCRYPT_MAX_BYTES = 72;

/** 3-20 chars, letters/numbers/underscore. Returns the trimmed name or null. */
export function validateUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < USERNAME_MIN || trimmed.length > USERNAME_MAX) return null;
  if (!/^[A-Za-z0-9_]+$/.test(trimmed)) return null;
  return trimmed;
}

/** Returns the password if its length fits bcrypt's input limit. */
export function validatePassword(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length < PASSWORD_MIN || Buffer.byteLength(raw) > BCRYPT_MAX_BYTES) return null;
  return raw;
}

export function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, passwordHash: string, legacySalt?: string): Promise<boolean> {
  try {
    if (/^\$2[aby]\$/.test(passwordHash)) {
      return Buffer.byteLength(password) <= BCRYPT_MAX_BYTES && await compare(password, passwordHash);
    }
    if (legacySalt === undefined || !/^[a-f0-9]{128}$/i.test(passwordHash)) return false;
    const derived = await scrypt(password, legacySalt, 64);
    const stored = Buffer.from(passwordHash, 'hex');
    return timingSafeEqual(stored, derived);
  } catch {
    return false;
  }
}

export interface PublicUser {
  username: string;
  createdAt: string;
}

export function toPublicUser(user: { username: unknown; createdAt?: unknown }): PublicUser {
  const createdAt =
    user.createdAt instanceof Date
      ? user.createdAt.toISOString()
      : typeof user.createdAt === 'string'
        ? user.createdAt
        : new Date().toISOString();
  return { username: String(user.username), createdAt };
}
