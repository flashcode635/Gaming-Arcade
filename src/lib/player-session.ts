import { createHmac, timingSafeEqual } from 'node:crypto';
import { validateUsername } from './auth';
import { getPrisma } from './prisma';

const lifetimeMs = 30 * 24 * 60 * 60 * 1000;

function signature(username: string, expires: string, passwordHash: string) {
  const key = /^[a-f0-9]+$/i.test(passwordHash)
    ? Buffer.from(passwordHash, 'hex')
    : Buffer.from(passwordHash, 'utf8');
  return createHmac('sha256', key)
    .update(`arcade-session-v1/${username}/${expires}`)
    .digest('base64url');
}

export function issuePlayerToken(username: string, passwordHash: string) {
  const expires = String(Date.now() + lifetimeMs);
  return `${username}.${expires}.${signature(username, expires, passwordHash)}`;
}

export async function authenticatedPlayer(request: Request) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([\w.-]+)$/)?.[1];
  const parts = token?.split('.');
  if (!parts || parts.length !== 3) return null;
  const [username, expires, proof] = parts;
  if (!validateUsername(username) || !/^\d{13}$/.test(expires) || Number(expires) <= Date.now())
    return null;
  const user = await getPrisma().user.findUnique({
    where: { username },
    select: { id: true, username: true, passwordHash: true },
  });
  if (!user?.passwordHash) return null;
  const expected = Buffer.from(signature(username, expires, user.passwordHash));
  const actual = Buffer.from(proof);
  return actual.length === expected.length && timingSafeEqual(actual, expected)
    ? { id: user.id, username: user.username }
    : null;
}
