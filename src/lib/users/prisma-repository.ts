import { Prisma } from '@prisma/client';
import { getPrisma } from '../prisma';
import type { UserRepository } from './repository';

export const prismaUserRepository: UserRepository = {
  async usernameExists(username) {
    const user = await getPrisma().user.findUnique({ where: { username }, select: { id: true } });
    return user !== null;
  },

  async create(user) {
    try {
      const amountUnits = BigInt(Math.round(user.balance * 100));
      await getPrisma().user.create({
        data: {
          ...user,
          wallet: { create: {
            balanceUnits: amountUnits,
            entries: { create: { eventKey: 'opening', kind: 'SIGNUP_BONUS', amountUnits } },
          } },
        },
        select: { id: true },
      });
      return 'created';
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return 'username_taken';
      }
      throw error;
    }
  },

  async findForLogin(username) {
    const user = await getPrisma().user.findUnique({
      where: { username },
      select: { id: true, username: true, salt: true, passwordHash: true, createdAt: true, balance: true },
    });
    if (!user) return null;

    return {
      id: user.id,
      username: user.username,
      salt: user.salt ?? undefined,
      passwordHash: user.passwordHash ?? undefined,
      createdAt: user.createdAt ?? undefined,
      balance: user.balance ?? undefined,
    };
  },
};
