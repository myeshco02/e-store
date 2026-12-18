import { execSync } from 'node:child_process';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { describeSubscriptionStore } from '../subscription-store.contract.js';
import { PrismaService } from './prisma.service.js';
import {
  PrismaSubscriptionQueries,
  PrismaSubscriptionRepository,
} from './prisma-subscription.repository.js';

// Real PostgreSQL in Docker (Testcontainers), schema from the committed migrations.
let container: StartedPostgreSqlContainer;
let prisma: PrismaService;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:18-alpine').start();
  const url = container.getConnectionUri();
  execSync('pnpm exec prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });
  prisma = new PrismaService(url);
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await container?.stop();
});

describeSubscriptionStore('PostgreSQL', async () => {
  await prisma.subscription.deleteMany();
  return {
    repository: new PrismaSubscriptionRepository(prisma),
    queries: new PrismaSubscriptionQueries(prisma),
  };
});
