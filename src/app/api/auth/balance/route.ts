import { authenticatedPlayer } from '@/lib/player-session';
import { loadWallet } from '@/lib/play/wallet';
import { getPrisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const player = await authenticatedPlayer(request);
  if (!player) return Response.json({ error: 'Sign in again.' }, { status: 401 });
  const wallet = await getPrisma().$transaction((tx) => loadWallet(tx, player.id));
  return Response.json(
    { balance: Number(wallet.balanceUnits) / 100 },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
