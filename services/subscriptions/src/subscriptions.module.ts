import { type DynamicModule, Logger, Module } from '@nestjs/common';
import { Clock, SubscriptionRepository } from './application/ports.js';
import { SubscriptionService } from './application/subscription.service.js';
import { BoxCountLimit } from './domain/box-count.js';
import {
  persistenceProviders,
  readPersistence,
} from './infrastructure/persistence.js';
import { SubscriptionSeeder } from './infrastructure/seed/subscription.seeder.js';
import { SystemClock } from './infrastructure/system-clock.js';
import { SubscriptionsController } from './presentation/subscriptions.controller.js';

type Env = Record<string, string | undefined>;

/** Composition root of Subskrypcje: adapters are chosen from the environment. */
@Module({})
export class SubscriptionsModule {
  static register(env: Env): DynamicModule {
    const persistence = readPersistence(env);
    new Logger(SubscriptionsModule.name).log(
      `Persistence: ${persistence.kind}`,
    );
    return {
      module: SubscriptionsModule,
      controllers: [SubscriptionsController],
      providers: [
        ...persistenceProviders(persistence),
        { provide: Clock, useClass: SystemClock },
        {
          provide: SubscriptionService,
          useFactory: (subscriptions: SubscriptionRepository, clock: Clock) =>
            new SubscriptionService(
              subscriptions,
              clock,
              BoxCountLimit.DEFAULT,
            ),
          inject: [SubscriptionRepository, Clock],
        },
        ...(env.NODE_ENV === 'development' ? [seeder] : []),
      ],
    };
  }
}

const seeder = {
  provide: SubscriptionSeeder,
  useFactory: (subscriptions: SubscriptionRepository) =>
    new SubscriptionSeeder(subscriptions),
  inject: [SubscriptionRepository],
};
