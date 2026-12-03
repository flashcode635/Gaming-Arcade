import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig } from 'prisma/config';
import { mongoDatabaseUri } from './src/lib/mongodb-uri';

if (existsSync('.env')) loadEnvFile('.env');

// Prisma 6's MongoDB CLI reads the URL from the schema datasource.
const uri = process.env.MONGODB_URI;
if (uri) process.env.MONGODB_URI = mongoDatabaseUri(uri);

export default defineConfig({
  schema: 'prisma/schema.prisma',
});
