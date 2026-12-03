import { Prisma } from '@prisma/client';
import { authenticatedPlayer } from '@/lib/player-session';
import { getPrisma } from '@/lib/prisma';
import { loadWallet } from '@/lib/play/wallet';
import { InvalidMove, requireMove, start, move, type State } from '@/lib/play/rules';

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
          const previous = runId
            ? await tx.gameRun.findFirst({
                where: { id: runId, userId: player.id, gameSlug: game },
              })
            : await tx.gameRun.findUnique({
                where: {
                  userId_gameSlug_requestId: { userId: player.id, gameSlug: game, requestId: key },
                },
              });
          const saved = previous?.result as unknown as
            | { state: State; key: string; view: Record<string, unknown>; sequence: number }
            | undefined;
          if (saved && previous && (saved.key === key || !runId))
            return {
              runId: previous.id,
              balance: Number(wallet.balanceUnits) / 100,
              ...saved.view,
              sequence: saved.sequence,
            };
          if (runId)
            requireMove(
              previous?.status === 'IN_PROGRESS' &&
                previous.rulesVersion === 1 &&
                saved &&
                saved.sequence === body.sequence,
            );
          const update = runId ? move(saved!.state, input) : start(game, input);
          const cost = 'cost' in update ? Number(update.cost) : 0;
          if (wallet.balanceUnits < BigInt(cost)) throw new InvalidMove('Insufficient credits.');
          if (!runId && body.previousRunId) {
            await tx.gameRun.updateMany({
              where: {
                id: body.previousRunId,
                userId: player.id,
                gameSlug: game,
                status: 'IN_PROGRESS',
              },
              data: { status: 'ABANDONED', endedAt: new Date() },
            });
          }
          const sequence = (saved?.sequence ?? -1) + 1;
          const result = {
            state: update.state,
            key,
            view: update.view,
            sequence,
          } as unknown as Prisma.InputJsonValue;
          const status = update.done ? 'COMPLETED' : 'IN_PROGRESS';
          const data = { result, status, endedAt: update.done ? new Date() : null } as const;
          const run = previous
            ? await tx.gameRun.update({ where: { id: previous.id }, data })
            : await tx.gameRun.create({
                data: {
                  ...data,
                  userId: player.id,
                  gameSlug: game,
                  requestId: key,
                  rulesVersion: 1,
                },
              });
          if (game === 'plinko' && 'path' in update.state && update.state.path) {
            const { path, multiplier, slotIndex } = update.state;
            await tx.plinkoRound.create({
              data: {
                gameRunId: run.id,
                slotIndex,
                path,
                multiplierBasisPoints: Math.round(multiplier * 10000),
              },
            });
          }
          const amounts = [
            ['GAME_CHARGE', -cost],
            ['GAME_PAYOUT', update.payout],
          ] as const;
          const entries = amounts
            .filter(([, units]) => units !== 0)
            .map(([kind, units]) => ({
              walletId: wallet.id,
              gameRunId: run.id,
              eventKey: `${run.id}/${sequence}/${kind}`,
              kind,
              amountUnits: BigInt(units),
            }));
          if (entries.length) await tx.walletEntry.createMany({ data: entries });
          const delta = BigInt(update.payout - cost);
          const updated =
            delta !== BigInt(0)
              ? await tx.wallet.update({
                  where: { id: wallet.id },
                  data: { balanceUnits: { increment: delta } },
                })
              : wallet;
          return {
            runId: run.id,
            balance: Number(updated.balanceUnits) / 100,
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
            ['P2034', 'P2002'].includes(error.code)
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
