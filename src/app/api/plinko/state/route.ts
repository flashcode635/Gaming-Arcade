import { authenticatedPlayer } from '@/lib/player-session';
import { getPrisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const player = await authenticatedPlayer(request);
  if (!player) return Response.json({ ok: false }, { status: 401 });
  const current = await getPrisma().plinkoRound.findMany({
    where: { userId: player.id, status: 'COMPLETED' },
    orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
    take: 10,
    select: { requestId: true, startedAt: true, state: { select: { slotIndex: true, multiplier: true } }, view: true },
  });
  const rounds = current.map(run => {
    const view = run.view as { bet: number; payout: number };
    return {
      id: run.requestId,
      createdAt: run.startedAt,
      slotIndex: run.state.slotIndex,
      multiplier: run.state.multiplier,
      bet: view.bet,
      payout: view.payout,
    };
  });
  return Response.json({ ok: true, rounds }, { headers: { 'Cache-Control': 'no-store' } });
}
