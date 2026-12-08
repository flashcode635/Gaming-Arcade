import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as play } from '@/app/api/play/route';
import { POST as drop } from '@/app/api/plinko/drop/route';
import { GET as balance } from '@/app/api/auth/balance/route';
import { POST as reset } from '@/app/api/plinko/reset/route';
import { GET as state } from '@/app/api/plinko/state/route';
import { GET as health } from '@/app/api/route';
import { pickSlotIndex } from '@/engine/plinkoEngine';
import { authenticatedPlayer } from '@/lib/player-session';
import { getPrisma } from '@/lib/prisma';

vi.mock('@/lib/player-session', () => ({ authenticatedPlayer: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ getPrisma: vi.fn() }));
vi.mock('@/engine/plinkoEngine', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/engine/plinkoEngine')>(),
  pickSlotIndex: vi.fn(),
}));

const player = { id: 'player', username: 'test_player' };
const runId = '0123456789abcdef01234567';
const rounds = { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() };
const tx = {
  wallet: { findUnique: vi.fn(), updateMany: vi.fn() },
  walletEntry: { createMany: vi.fn() },
  plinkoRound: rounds,
  snakeRound: rounds,
  memoryMatchRound: rounds,
};
const transaction = vi.fn();

function request(body: unknown = {}, headers?: HeadersInit) {
  return new Request('http://localhost/api/play', { method: 'POST', body: JSON.stringify(body), headers });
}

function plinko() {
  return request({ game: 'plinko', key: 'drop-1' });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(authenticatedPlayer).mockResolvedValue(player);
  vi.mocked(getPrisma).mockReturnValue({ $transaction: transaction, plinkoRound: rounds } as unknown as ReturnType<typeof getPrisma>);
  transaction.mockImplementation((callback: (client: typeof tx) => unknown) => callback(tx));
  tx.wallet.findUnique.mockResolvedValue({ id: 'wallet', balanceUnits: BigInt(100) });
  tx.wallet.updateMany.mockResolvedValue({ count: 1 });
  rounds.create.mockResolvedValue({ id: runId });
  vi.mocked(pickSlotIndex).mockReturnValue(4);
});

describe('play wallet API', () => {
  it('rejects unauthenticated play before opening a transaction', async () => {
    vi.mocked(authenticatedPlayer).mockResolvedValue(null);
    expect((await play(plinko())).status).toBe(401);
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([
    null, {}, { game: 'plinko', key: '' }, { game: 'plinko', key: 'x'.repeat(65) },
    { game: 'plinko', key: 'invalid key' }, { game: 'plinko', key: 'k', input: [] },
    { game: 'plinko', key: 'k', input: null }, { game: 'plinko', key: 'k', runId: 'bad' },
    { game: 'plinko', key: 'k', previousRunId: 'bad' },
  ])('rejects malformed request %j', async (body) => {
    expect((await play(request(body))).status).toBe(400);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON and unknown games', async () => {
    expect((await play(new Request('http://localhost', { method: 'POST', body: '{' }))).status).toBe(400);
    expect((await play(request({ game: 'unknown', key: 'k' }))).status).toBe(400);
    expect(tx.wallet.updateMany).not.toHaveBeenCalled();
  });

  it.each([{ slot: 4, payout: 25 }, { slot: 0, payout: 500 }])(
    'records a separate charge and payout for Plinko slot $slot',
    async ({ slot, payout }) => {
      vi.mocked(pickSlotIndex).mockReturnValue(slot);
      const response = await play(plinko());
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ runId, balance: payout / 100, sequence: 0 });
      expect(rounds.create).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({ status: 'COMPLETED', betUnits: BigInt(100), payoutUnits: BigInt(payout) }),
      }));
      expect(tx.walletEntry.createMany).toHaveBeenCalledWith({ data: [
        { kind: 'GAME_CHARGE', eventKey: `${runId}/0/GAME_CHARGE`, amountUnits: BigInt(-100), balanceAfterUnits: BigInt(0), roundGame: 'plinko', roundId: runId, walletId: 'wallet' },
        { kind: 'GAME_PAYOUT', eventKey: `${runId}/0/GAME_PAYOUT`, amountUnits: BigInt(payout), balanceAfterUnits: BigInt(payout), roundGame: 'plinko', roundId: runId, walletId: 'wallet' },
      ] });
    },
  );

  it('rejects a wager one unit over balance even when the outcome would pay more', async () => {
    tx.wallet.findUnique.mockResolvedValue({ id: 'wallet', balanceUnits: BigInt(99) });
    vi.mocked(pickSlotIndex).mockReturnValue(0);
    expect((await play(plinko())).status).toBe(402);
    expect(rounds.create).not.toHaveBeenCalled();
    expect(tx.walletEntry.createMany).not.toHaveBeenCalled();
  });

  it('does not charge or create a ledger entry for a free round', async () => {
    expect((await play(request({ game: 'memory', key: 'free' }))).status).toBe(200);
    expect(rounds.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'IN_PROGRESS', betUnits: BigInt(0) }),
    }));
    expect(tx.wallet.updateMany).not.toHaveBeenCalled();
    expect(tx.walletEntry.createMany).not.toHaveBeenCalled();
  });

  it('returns a replay without rerolling or writing wallet entries', async () => {
    rounds.findUnique.mockResolvedValue({ id: runId, sequence: 0, view: { payout: 0.25 } });
    const response = await play(plinko());
    expect(await response.json()).toEqual({ runId, sequence: 0, payout: 0.25, balance: 1 });
    expect(rounds.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_requestId: { userId: player.id, requestId: 'drop-1' } },
    }));
    expect(pickSlotIndex).not.toHaveBeenCalled();
    expect(tx.wallet.updateMany).not.toHaveBeenCalled();
    expect(tx.walletEntry.createMany).not.toHaveBeenCalled();
  });

  it.each([
    null,
    { status: 'COMPLETED', sequence: 0, rulesVersion: 1 },
    { status: 'ABANDONED', sequence: 0, rulesVersion: 1 },
    { status: 'IN_PROGRESS', sequence: 1, rulesVersion: 1 },
    { status: 'IN_PROGRESS', sequence: 0, rulesVersion: 2 },
  ])('rejects an unavailable or stale round %j', async (round) => {
    rounds.findUnique.mockResolvedValue(round);
    expect((await play(request({ game: 'snake', key: 'move-1', runId, sequence: 0 }))).status).toBe(400);
    expect(rounds.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: player.id, id: runId } }));
    expect(rounds.update).not.toHaveBeenCalled();
    expect(tx.walletEntry.createMany).not.toHaveBeenCalled();
  });

  it.each(['P2034', 'P2002', 'P2025'])('retries the entire transaction after %s', async (code) => {
    transaction.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('conflict', { code, clientVersion: 'test' }));
    expect((await play(plinko())).status).toBe(200);
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(tx.walletEntry.createMany).toHaveBeenCalledTimes(1);
  });

  it('stops retrying after three transaction conflicts', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      transaction.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('conflict', { code: 'P2034', clientVersion: 'test' }));
      expect((await play(plinko())).status).toBe(503);
      expect(transaction).toHaveBeenCalledTimes(3);
    } finally {
      log.mockRestore();
    }
  });

  it('returns 503 when ledger writing fails and does not retry an unknown error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      tx.walletEntry.createMany.mockRejectedValue(new Error('write failed'));
      expect((await play(plinko())).status).toBe(503);
      expect(transaction).toHaveBeenCalledTimes(1);
    } finally {
      log.mockRestore();
    }
  });
});

describe('related API routes', () => {
  it('reports the wallet balance with caching disabled', async () => {
    const response = await balance(request());
    expect(await response.json()).toEqual({ balance: 1 });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('rejects unauthenticated balance and Plinko history requests', async () => {
    vi.mocked(authenticatedPlayer).mockResolvedValue(null);
    expect((await balance(request())).status).toBe(401);
    expect((await state(request())).status).toBe(401);
    expect(transaction).not.toHaveBeenCalled();
    expect(rounds.findMany).not.toHaveBeenCalled();
  });

  it('uses the header key for legacy Plinko drops and returns the legacy envelope', async () => {
    const response = await drop(request({ roundId: 'body-key' }, { 'Idempotency-Key': 'header-key' }));
    expect(await response.json()).toMatchObject({ ok: true, balance: 0.25, round: { id: 'header-key', payout: 0.25 } });
  });

  it('limits Plinko history to the current player and ten completed rounds', async () => {
    rounds.findMany.mockResolvedValue([]);
    expect(await (await state(request())).json()).toEqual({ ok: true, rounds: [] });
    expect(rounds.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: player.id, status: 'COMPLETED' },
      take: 10,
    }));
  });

  it('treats board reset as cosmetic', async () => {
    expect(await (await reset()).json()).toEqual({ ok: true });
    expect(getPrisma).not.toHaveBeenCalled();
  });

  it('serves the API health response', async () => {
    expect(await (await health()).json()).toEqual({ message: 'Hello, world!' });
  });
});
