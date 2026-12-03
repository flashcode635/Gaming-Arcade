import { issuePlayerToken } from '@/lib/player-session';
import { NextResponse, type NextRequest } from 'next/server';
import { userRepository } from '@/lib/users';
import { hashPassword, toPublicUser, validatePassword, validateUsername } from '@/lib/auth';
import { SIGNUP_BONUS } from '@/lib/wallet-constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/signup  Body: { username, password }
 * Creates the player with a unique username.
 * Passwords are stored as scrypt(salt + hash) — never in plain text.
 */
export async function POST(request: NextRequest) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const payload = (body ?? {}) as { username?: unknown; password?: unknown };

  const username = validateUsername(payload.username);
  if (!username) {
    return NextResponse.json(
      { ok: false, error: 'Invalid username — 3-20 characters, letters, numbers or underscore only.' },
      { status: 400 },
    );
  }
  const password = validatePassword(payload.password);
  if (!password) {
    return NextResponse.json(
      { ok: false, error: 'Invalid password — minimum 6 characters.' },
      { status: 400 },
    );
  }

  try {
    if (await userRepository.usernameExists(username)) {
      return NextResponse.json({ ok: false, error: 'Username already taken.' }, { status: 409 });
    }

    const { salt, hash } = await hashPassword(password);
    const createdAt = new Date();
    const startingBalance = SIGNUP_BONUS;
    const result = await userRepository.create({
      username,
      salt,
      passwordHash: hash,
      balance: startingBalance,
      createdAt,
      lastLoginAt: createdAt,
    });
    if (result === 'username_taken') {
      return NextResponse.json({ ok: false, error: 'Username already taken.' }, { status: 409 });
    }

    return NextResponse.json(
      { ok: true, token: issuePlayerToken(username, hash), user: toPublicUser({ username, createdAt }), balance: startingBalance },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[auth/signup] failed:', err);
    return NextResponse.json({ ok: false, error: 'SERVER_ERROR' }, { status: 500 });
  }
}
