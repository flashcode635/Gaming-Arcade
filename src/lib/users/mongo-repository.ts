import { BSON, MongoServerError } from 'mongodb';
import { getDb } from '../mongo';
import type { LoginUser, UserRepository } from './repository';

type UserDocument = Omit<LoginUser, 'id'> & {
  lastLoginAt?: Date;
  balanceUpdatedAt?: Date;
};

async function users() {
  return (await getDb()).collection<UserDocument>('users');
}

export const mongoUserRepository: UserRepository = {
  async usernameExists(username) {
    const user = await (await users()).findOne({ username }, { projection: { _id: 1 } });
    return user !== null;
  },

  async create(user) {
    const collection = await users();
    try {
      await collection.insertOne(user);
      return 'created';
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) return 'username_taken';
      throw error;
    }
  },

  async findForLogin(username) {
    const user = await (await users()).findOne({ username }, {
      projection: { username: 1, salt: 1, passwordHash: 1, createdAt: 1, balance: 1 },
    });
    if (!user) return null;

    const { _id, ...fields } = user;
    return { id: BSON.EJSON.stringify(_id, { relaxed: false }), ...fields };
  },

  async recordLogin(id, at) {
    const _id = BSON.EJSON.parse(id, { relaxed: false });
    await (await users()).updateOne({ _id }, { $set: { lastLoginAt: at } });
  },

  async updateBalance(username, balance, at) {
    const result = await (await users()).updateOne(
      { username },
      { $set: { balance, balanceUpdatedAt: at } },
    );
    return result.matchedCount > 0;
  },
};
