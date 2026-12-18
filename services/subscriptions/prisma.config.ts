import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Unset during `prisma generate` (build, Docker image): it needs no database.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
