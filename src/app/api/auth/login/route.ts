import { issuePlayerToken } from '@/lib/player-session';
import { NextResponse, type NextRequest } from 'next/server';
import { userRepository } from '@/lib/users';
import { toPublicUser, validateUsername, verifyPassword } from '@/lib/auth';
import { loadWallet } from '@/lib/play/wallet';
import { getPrisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/login  Body: { username, password }
 * Verifies the player's scrypt password hash.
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
  const password = typeof payload.password === 'string' ? payload.password : '';
  if (!username || password.length === 0) {
    return NextResponse.json({ ok: false, error: 'Invalid username or password.' }, { status: 400 });
  }

  try {
    const user = await userRepository.findForLogin(username);

    if (!user || typeof user.salt !== 'string' || typeof user.passwordHash !== 'string') {
      return NextResponse.json({ ok: false, error: 'Invalid username or password.' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.salt, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ ok: false, error: 'Invalid username or password.' }, { status: 401 });
    }

    const wallet = await getPrisma().$transaction(async tx => {
      await tx.user.update({where:{id:user.id},data:{lastLoginAt:new Date()},select:{id:true}});
      return loadWallet(tx,user.id);
    });
    const balance = Number(wallet.balanceUnits)/100;
    return NextResponse.json(
      { ok: true, token: issuePlayerToken(username, user.passwordHash), user: toPublicUser(user), balance },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[auth/login] failed:', err);
    return NextResponse.json({ ok: false, error: 'SERVER_ERROR' }, { status: 500 });
  }
}
