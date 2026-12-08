import type { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyWalletDelta, loadWallet } from '@/lib/play/wallet';
import { SIGNUP_BONUS } from '@/lib/wallet-constants';

const wallet = { id: 'wallet', balanceUnits: BigInt(100) };
const db = {
  wallet: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  user: { findUniqueOrThrow: vi.fn() },
};
const tx = db as unknown as Prisma.TransactionClient;

beforeEach(() => vi.resetAllMocks());

describe('opening balance', () => {
  it('returns an existing wallet without reapplying the opening credit', async () => {
    db.wallet.findUnique.mockResolvedValue(wallet);
    await expect(loadWallet(tx, 'user')).resolves.toEqual(wallet);
    expect(db.user.findUniqueOrThrow).not.toHaveBeenCalled();
    expect(db.wallet.create).not.toHaveBeenCalled();
  });

  it.each([
    { balance: 0, units: 0 },
    { balance: 1.234, units: 123 },
    { balance: null, units: SIGNUP_BONUS * 100 },
  ])('creates an opening ledger entry for legacy balance $balance', async ({ balance, units }) => {
    db.wallet.findUnique.mockResolvedValue(null);
    db.user.findUniqueOrThrow.mockResolvedValue({ balance });
    await loadWallet(tx, 'user');
    expect(db.wallet.create).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        userId: 'user',
        balanceUnits: BigInt(units),
        entries: { create: { eventKey: 'opening', kind: 'OPENING_BALANCE', amountUnits: BigInt(units) } },
      },
    }));
  });
});

describe('wallet deltas', () => {
  it('does not write for a zero delta', async () => {
    await expect(applyWalletDelta(tx, wallet, BigInt(0))).resolves.toBe(wallet.balanceUnits);
    expect(db.wallet.updateMany).not.toHaveBeenCalled();
  });

  it('credits using an increment', async () => {
    db.wallet.updateMany.mockResolvedValue({ count: 1 });
    await expect(applyWalletDelta(tx, wallet, BigInt(17))).resolves.toBe(BigInt(117));
    expect(db.wallet.updateMany).toHaveBeenCalledWith({
      where: { id: wallet.id },
      data: { balanceUnits: { increment: BigInt(17) } },
    });
  });

  it('permits exact depletion and checks available units in the write filter', async () => {
    db.wallet.updateMany.mockResolvedValue({ count: 1 });
    await expect(applyWalletDelta(tx, wallet, BigInt(-100))).resolves.toBe(BigInt(0));
    expect(db.wallet.updateMany).toHaveBeenCalledWith({
      where: { id: wallet.id, balanceUnits: { gte: BigInt(100) } },
      data: { balanceUnits: { increment: BigInt(-100) } },
    });
  });

  it('rejects a debit when the stored wallet no longer has enough credits', async () => {
    db.wallet.updateMany.mockResolvedValue({ count: 0 });
    await expect(applyWalletDelta(tx, wallet, BigInt(-100))).rejects.toThrow('Insufficient credits.');
  });
});
