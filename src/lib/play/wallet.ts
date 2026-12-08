import type { Prisma } from '@prisma/client';
import { SIGNUP_BONUS } from '../wallet-constants';
import { InvalidMove } from './rules';

export async function loadWallet(tx: Prisma.TransactionClient, userId: string) {
  const select = { id: true, balanceUnits: true } as const;
  const wallet = await tx.wallet.findUnique({ where: { userId }, select });
  if (wallet) return wallet;
  const user = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: { balance: true },
  });
  const balanceUnits = BigInt(Math.round((user.balance ?? SIGNUP_BONUS) * 100));
  return tx.wallet.create({
    select,
    data: {
      userId,
      balanceUnits,
      entries: {
        create: {
          eventKey: 'opening',
          kind: 'OPENING_BALANCE',
          amountUnits: balanceUnits,
        },
      },
    },
  });
}

const ZERO = BigInt(0);

/**
 * Atomically applies a net balance change inside the caller's transaction and returns the
 * new balance. Debits are guarded in the write itself (balance >= amount), so the balance
 * can never go negative even if two requests race on a stale read.
 */
export async function applyWalletDelta(
  tx: Prisma.TransactionClient,
  wallet: { id: string; balanceUnits: bigint },
  delta: bigint,
): Promise<bigint> {
  if (delta === ZERO) return wallet.balanceUnits;
  const moved = await tx.wallet.updateMany({
    where: delta < ZERO ? { id: wallet.id, balanceUnits: { gte: -delta } } : { id: wallet.id },
    data: { balanceUnits: { increment: delta } },
  });
  if (moved.count !== 1) throw new InvalidMove('Insufficient credits.');
  // The read and guarded increment share the caller's transaction snapshot.
  return wallet.balanceUnits + delta;
}
