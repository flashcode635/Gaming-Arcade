import type { Prisma } from '@prisma/client';
import { SIGNUP_BONUS } from '../wallet-constants';

export async function loadWallet(tx: Prisma.TransactionClient, userId: string) {
  const wallet = await tx.wallet.findUnique({ where: { userId } });
  if (wallet) return wallet;
  const user = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: { balance: true },
  });
  const balanceUnits = BigInt(Math.round((user.balance ?? SIGNUP_BONUS) * 100));
  return tx.wallet.create({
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
