import { PrismaClient } from '@prisma/client';
import { mongoDatabaseUri } from './mongodb-uri';

const cached = globalThis as typeof globalThis & { __neonPrisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!cached.__neonPrisma) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI is required');
    cached.__neonPrisma = new PrismaClient({ datasourceUrl: mongoDatabaseUri(uri) });
  }
  return cached.__neonPrisma;
}
