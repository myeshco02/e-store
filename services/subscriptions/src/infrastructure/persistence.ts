import type { Provider } from '@nestjs/common';
import {
  SubscriptionQueries,
  SubscriptionRepository,
} from '../application/ports.js';
import { InMemorySubscriptionRepository } from './in-memory-subscription.repository.js';
import { PrismaService } from './prisma/prisma.service.js';
import {
  PrismaSubscriptionQueries,
  PrismaSubscriptionRepository,
} from './prisma/prisma-subscription.repository.js';

export type Persistence =
  | { readonly kind: 'in-memory' }
  | { readonly kind: 'postgres'; readonly databaseUrl: string };

/** PERSISTENCE=in-memory (default, no database) or postgres (needs DATABASE_URL). */
export function readPersistence(
  env: Record<string, string | undefined>,
): Persistence {
  const kind = env.PERSISTENCE ?? 'in-memory';
  if (kind === 'in-memory') return { kind };
  if (kind !== 'postgres') {
    throw new Error(`PERSISTENCE must be in-memory or postgres, got "${kind}"`);
  }
  if (!env.DATABASE_URL) {
    throw new Error('PERSISTENCE=postgres needs DATABASE_URL');
  }
  return { kind, databaseUrl: env.DATABASE_URL };
}

/** Adapters of the Subskrypcje ports. Singletons: no state per request. */
export function persistenceProviders(persistence: Persistence): Provider[] {
  if (persistence.kind === 'in-memory') {
    return [
      InMemorySubscriptionRepository,
      {
        provide: SubscriptionRepository,
        useExisting: InMemorySubscriptionRepository,
      },
      {
        provide: SubscriptionQueries,
        useExisting: InMemorySubscriptionRepository,
      },
    ];
  }
  return [
    {
      provide: PrismaService,
      useFactory: () => new PrismaService(persistence.databaseUrl),
    },
    {
      provide: SubscriptionRepository,
      useFactory: (prisma: PrismaService) =>
        new PrismaSubscriptionRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: SubscriptionQueries,
      useFactory: (prisma: PrismaService) =>
        new PrismaSubscriptionQueries(prisma),
      inject: [PrismaService],
    },
  ];
}
