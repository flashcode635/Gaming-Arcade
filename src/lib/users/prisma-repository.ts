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
      await getPrisma().user.create({ data: user, select: { id: true } });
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

  async recordLogin(id, at) {
    await getPrisma().user.updateMany({ where: { id }, data: { lastLoginAt: at } });
  },

  async updateBalance(username, balance, at) {
    try {
      await getPrisma().user.update({
        where: { username },
        data: { balance, balanceUpdatedAt: at },
        select: { id: true },
      });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return false;
      throw error;
    }
  },
};
