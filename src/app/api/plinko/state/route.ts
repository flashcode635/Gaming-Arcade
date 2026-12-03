import { authenticatedPlayer } from '@/lib/player-session';
import { getPrisma } from '@/lib/prisma';
import { DROP_BET } from '@/engine/plinkoEngine';

export async function GET(request: Request) {
  const player = await authenticatedPlayer(request);
  if (!player) return Response.json({ ok: false }, { status: 401 });
  const runs = await getPrisma().gameRun.findMany({
    where: { userId: player.id, gameSlug: 'plinko', status: 'COMPLETED' },
    orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
    take: 10,
    select: {
      requestId: true,
      startedAt: true,
      plinkoRound: { select: { slotIndex: true, multiplierBasisPoints: true } },
    },
  });
  const rounds = runs.flatMap((run) => {
    if (!run.plinkoRound) return [];
    const multiplier = run.plinkoRound.multiplierBasisPoints / 10000;
    return [
      {
        id: run.requestId,
        createdAt: run.startedAt,
        slotIndex: run.plinkoRound.slotIndex,
        multiplier,
        bet: DROP_BET,
        payout: DROP_BET * multiplier,
      },
    ];
  });
  return Response.json({ ok: true, rounds }, { headers: { 'Cache-Control': 'no-store' } });
}
