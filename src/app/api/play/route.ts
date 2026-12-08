import { Prisma } from '@prisma/client';
import { authenticatedPlayer } from '@/lib/player-session';
import { getPrisma } from '@/lib/prisma';
import { applyWalletDelta, loadWallet } from '@/lib/play/wallet';
import { InvalidMove, requireMove, start, move, type State } from '@/lib/play/rules';

import { roundTable, saveRound } from '@/lib/play/rounds';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    const player = await authenticatedPlayer(request);
    if (!player) return Response.json({ error: 'Sign in again.' }, { status: 401 });
    const body = await request.json().catch(() => null);
    requireMove(
      body &&
        typeof body.game === 'string' &&
        typeof body.key === 'string' &&
        /^[\w-]{1,64}$/.test(body.key),
    );
    const { game, key, input = {}, runId } = body;
    requireMove(input && typeof input === 'object' && !Array.isArray(input));
    requireMove(runId === undefined || (typeof runId === 'string' && /^[a-f0-9]{24}$/.test(runId)));
    requireMove(
      body.previousRunId === undefined ||
        (typeof body.previousRunId === 'string' && /^[a-f0-9]{24}$/.test(body.previousRunId)),
    );
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await getPrisma().$transaction(async (tx) => {
          const wallet = await loadWallet(tx, player.id);
          const table = roundTable(tx, game);
          const current = await table.findUnique({
            where: runId ? { userId: player.id, id: runId } : { userId_requestId: { userId: player.id, requestId: key } },
            select: { id: true, lastKey: true, sequence: true, status: true, rulesVersion: true, state: true, view: true, payoutUnits: true },
          });
          if (current && (current.lastKey === key || !runId))
            return {
              runId: current.id,
              balance: Number(wallet.balanceUnits) / 100,
              ...(current.view as Record<string, unknown>),
              sequence: current.sequence,
            };
          if (runId)
            requireMove(
              current?.status === 'IN_PROGRESS' &&
                current.rulesVersion === 1 &&
                current.sequence === body.sequence,
            );
          const update = current ? move(current.state as State, input) : start(game, input);
          const cost = 'cost' in update ? Number(update.cost) : 0;
          if (wallet.balanceUnits < BigInt(cost)) throw new InvalidMove('Insufficient credits.');
          if (!runId && body.previousRunId) {
            await table.updateMany({
              where: { id: body.previousRunId, userId: player.id, status: 'IN_PROGRESS' },
              data: { status: 'ABANDONED', endedAt: new Date() },
            });
          }
          const sequence = (current?.sequence ?? -1) + 1;
          const status = update.done ? 'COMPLETED' : 'IN_PROGRESS';
          const endedAt = update.done ? new Date() : null;
          const payoutUnits = BigInt(update.payout);
          const run = await saveRound(tx, game, current?.id, { userId: player.id, requestId: key }, {
            status, endedAt, sequence, lastKey: key,
            view: update.view as Prisma.InputJsonValue,
            payoutUnits: (current?.payoutUnits ?? BigInt(0)) + payoutUnits,
            settledAt: endedAt,
            ...(current ? {} : { betUnits: BigInt(cost) }),
          }, update.state, current?.sequence);
          const after = await applyWalletDelta(tx, wallet, payoutUnits - BigInt(cost));
          const amounts = [
            ['GAME_CHARGE', -cost, after - payoutUnits],
            ['GAME_PAYOUT', update.payout, after],
          ] as const;
          const entries = amounts
            .filter(([, units]) => units !== 0)
            .map(([kind, units, balanceAfterUnits]) => ({
              walletId: wallet.id,
              roundGame: game,
              roundId: run.id,
              eventKey: `${run.id}/${sequence}/${kind}`,
              kind,
              amountUnits: BigInt(units),
              balanceAfterUnits,
            }));
          if (entries.length) await tx.walletEntry.createMany({ data: entries });
          return {
            runId: run.id,
            balance: Number(after) / 100,
            ...update.view,
            sequence,
          };
        });
        return Response.json(result);
      } catch (error) {
        if (
          attempt >= 2 ||
          !(
            error instanceof Prisma.PrismaClientKnownRequestError &&
            ['P2034', 'P2002', 'P2025'].includes(error.code)
          )
        )
          throw error;
      }
    }
  } catch (error) {
    if (error instanceof InvalidMove)
      return Response.json(
        { error: error.message },
        { status: error.message === 'Insufficient credits.' ? 402 : 400 },
      );
    console.error(
      '[play]',
      error instanceof Prisma.PrismaClientKnownRequestError ? error.code : 'transaction failed',
    );
    return Response.json({ error: 'Could not save this move.' }, { status: 503 });
  }
}
