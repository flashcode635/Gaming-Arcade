import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as check } from '@/app/api/auth/check/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { POST as login } from '@/app/api/auth/login/route';
import { GET as balance } from '@/app/api/auth/balance/route';
import { POST as play } from '@/app/api/play/route';
import { POST as drop } from '@/app/api/plinko/drop/route';
import { POST as reset } from '@/app/api/plinko/reset/route';
import { GET as state } from '@/app/api/plinko/state/route';
import { GET as openApi } from '@/app/api/openapi.json/route';
import { issuePlayerToken } from '@/lib/player-session';
import { getPrisma } from '@/lib/prisma';
import { applyWalletDelta } from '@/lib/play/wallet';
import { SIGNUP_BONUS } from '@/lib/wallet-constants';

const password = 'vitest-fixture-password';
const fixturePrefix = `vt_${randomBytes(5).toString('hex')}`;

function request(path: string, body?: unknown, token?: string) {
  return new NextRequest(`http://localhost/api/${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    ...(body !== undefined && { method: 'POST', body: JSON.stringify(body) }),
  });
}

function start(token: string, key: string, game = 'plinko', input = {}) {
  return play(request('play', { game, key, input }, token));
}

async function legacyAccount(label: string, credits: number) {
  const username = `${fixturePrefix}_${label}`;
  const passwordHash = randomBytes(32).toString('hex');
  const user = await getPrisma().user.create({ data: { username, passwordHash, balance: credits } });
  return { user, token: issuePlayerToken(username, passwordHash) };
}

async function accountWallet(userId: string) {
  return getPrisma().wallet.findUniqueOrThrow({ where: { userId }, include: { entries: true } });
}

describe.skipIf(process.env.RUN_MONGO_TESTS !== '1')('API with MongoDB', () => {
  beforeAll(() => {
    if (existsSync('.env')) loadEnvFile('.env');
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required for MongoDB tests');
    console.info(`Retaining test accounts with prefix ${fixturePrefix}`);
  });

  afterAll(async () => {
    if (process.env.MONGODB_URI) await getPrisma().$disconnect();
  });

  it('signs up, checks availability, logs in and credits the bonus exactly once', async () => {
    const username = `${fixturePrefix}_auth`;
    const checkUsername = () => check(request(`auth/check?username=${username}`));
    expect(await (await checkUsername()).json()).toEqual({ ok: true, available: true });
    const signupResponse = await signup(request('auth/signup', { username, password }));
    expect(signupResponse.status).toBe(200);
    const created = await signupResponse.json();
    expect(created).toMatchObject({ ok: true, balance: SIGNUP_BONUS, user: { username } });
    expect(created.user).not.toHaveProperty('passwordHash');
    expect(await (await checkUsername()).json()).toEqual({ ok: true, available: false });
    expect((await signup(request('auth/signup', { username, password }))).status).toBe(409);
    expect((await login(request('auth/login', { username, password: 'wrong-password' }))).status).toBe(401);
    const loginResponse = await login(request('auth/login', { username, password }));
    expect(loginResponse.status).toBe(200);
    const session = await loginResponse.json();
    expect(await (await balance(request('auth/balance', undefined, session.token))).json()).toEqual({ balance: SIGNUP_BONUS });
    const user = await getPrisma().user.findUniqueOrThrow({ where: { username } });
    const wallet = await accountWallet(user.id);
    expect(wallet.entries).toMatchObject([{ kind: 'SIGNUP_BONUS', amountUnits: wallet.balanceUnits }]);
  });

  it('settles and replays a Plinko drop, exposes history, and retains it after reset', async () => {
    const { user, token } = await legacyAccount('exact', 1);
    const dropOnce = () => drop(request('plinko/drop', { roundId: 'exact-stake' }, token));
    const response = await dropOnce();
    expect(response.status).toBe(200);
    const settled = await response.json();
    expect(settled).toMatchObject({ ok: true, round: { id: 'exact-stake', bet: 1, payout: settled.balance } });
    expect(await (await dropOnce()).json()).toEqual(settled);
    expect(await (await reset()).json()).toEqual({ ok: true });
    expect(await (await state(request('plinko/state', undefined, token))).json()).toMatchObject({
      ok: true, rounds: [{ id: 'exact-stake', bet: 1, payout: settled.balance }],
    });
    const wallet = await accountWallet(user.id);
    const payoutUnits = BigInt(Math.round(settled.balance * 100));
    expect(wallet.balanceUnits).toBe(payoutUnits);
    expect(wallet.entries).toHaveLength(3);
    expect(wallet.entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'OPENING_BALANCE', amountUnits: BigInt(100) }),
      expect.objectContaining({ kind: 'GAME_CHARGE', amountUnits: BigInt(-100), balanceAfterUnits: BigInt(0) }),
      expect.objectContaining({ kind: 'GAME_PAYOUT', amountUnits: payoutUnits, balanceAfterUnits: payoutUnits }),
    ]));
  });

  it('leaves a low-balance account unchanged after a rejected round', async () => {
    const { user, token } = await legacyAccount('low', 0.99);
    expect(await (await balance(request('auth/balance', undefined, token))).json()).toEqual({ balance: 0.99 });
    expect((await start(token, 'too-expensive')).status).toBe(402);
    const wallet = await accountWallet(user.id);
    expect(wallet.balanceUnits).toBe(BigInt(99));
    expect(wallet.entries).toMatchObject([{ kind: 'OPENING_BALANCE', amountUnits: BigInt(99) }]);
    expect(await getPrisma().plinkoRound.count({ where: { userId: user.id } })).toBe(0);
  });

  it('commits one round and one charge for two simultaneous requests with the same key', async () => {
    const { user, token } = await legacyAccount('replay', 1);
    const responses = await Promise.all([start(token, 'same-key'), start(token, 'same-key')]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    const [first, second] = await Promise.all(responses.map((response) => response.json()));
    expect(first).toEqual(second);
    const wallet = await accountWallet(user.id);
    expect(wallet.entries).toHaveLength(3);
    expect(await getPrisma().plinkoRound.count({ where: { userId: user.id } })).toBe(1);
  });

  it('prevents simultaneous distinct wagers from overspending one credit', async () => {
    const { user, token } = await legacyAccount('race', 1);
    await balance(request('auth/balance', undefined, token));
    const responses = await Promise.all([
      start(token, 'wager-1', 'minesweeper', { bet: 1 }),
      start(token, 'wager-2', 'minesweeper', { bet: 1 }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 402]);
    const wallet = await accountWallet(user.id);
    expect(wallet.balanceUnits).toBe(BigInt(0));
    expect(wallet.entries.filter((entry) => entry.kind === 'GAME_CHARGE')).toHaveLength(1);
    expect(await getPrisma().minesweeperRound.count({ where: { userId: user.id } })).toBe(1);
  });

  it('pays Minesweeper cash-out once and rejects stale, foreign, and post-settlement moves', async () => {
    const { user, token } = await legacyAccount('cash', 1);
    const other = await legacyAccount('other', 1);
    const started = await start(token, 'mine-start', 'minesweeper', { bet: 1 });
    expect(started.status).toBe(200);
    const { runId } = await started.json();
    const round = await getPrisma().minesweeperRound.findUniqueOrThrow({ where: { id: runId } });
    const safeCell = Array.from({ length: 25 }, (_, cell) => cell).find((cell) => !round.state.mines.includes(cell));
    const move = (key: string, sequence: number, input: object, bearer = token) =>
      play(request('play', { game: 'minesweeper', runId, key, sequence, input }, bearer));

    expect((await move('foreign', 0, { cashOut: true }, other.token)).status).toBe(400);
    expect((await move('reveal', 0, { cell: safeCell })).status).toBe(200);
    expect((await move('stale', 0, { cashOut: true })).status).toBe(400);
    const settled = await move('cash-out', 1, { cashOut: true });
    expect(settled.status).toBe(200);
    const result = await settled.json();
    expect(result).toMatchObject({ runId, sequence: 2, balance: 0.2 });
    expect(await (await move('cash-out', 1, { cashOut: true })).json()).toEqual(result);
    expect((await move('cash-again', 2, { cashOut: true })).status).toBe(400);

    const wallet = await accountWallet(user.id);
    expect(wallet.balanceUnits).toBe(BigInt(20));
    expect(wallet.entries).toHaveLength(3);
    expect(wallet.entries).toContainEqual(expect.objectContaining({
      roundId: runId, kind: 'GAME_PAYOUT', amountUnits: BigInt(20), balanceAfterUnits: BigInt(20),
    }));
  });

  it('rolls back a balance increment on transaction failure', async () => {
    const { user, token } = await legacyAccount('undo', 2);
    await balance(request('auth/balance', undefined, token));
    const wallet = await accountWallet(user.id);
    await expect(getPrisma().$transaction(async (tx) => {
      await applyWalletDelta(tx, wallet, BigInt(-100));
      throw new Error('intentional rollback');
    })).rejects.toThrow('intentional rollback');
    expect(await accountWallet(user.id)).toMatchObject({
      balanceUnits: BigInt(200), entries: [{ kind: 'OPENING_BALANCE', amountUnits: BigInt(200) }],
    });
  });
});

it('publishes the wallet API paths in the OpenAPI document', async () => {
  const response = await openApi();
  expect(response.status).toBe(200);
  expect((await response.json()).paths).toEqual(expect.objectContaining({
    '/api/play': expect.any(Object),
    '/api/auth/balance': expect.any(Object),
  }));
});
