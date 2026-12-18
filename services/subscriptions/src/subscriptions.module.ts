import { Module } from '@nestjs/common';
import { Clock, SubscriptionRepository } from './application/ports.js';
import { SubscriptionService } from './application/subscription.service.js';
import { BoxCountLimit } from './domain/box-count.js';
import { InMemorySubscriptionRepository } from './infrastructure/in-memory-subscription.repository.js';
import { SystemClock } from './infrastructure/system-clock.js';
import { SubscriptionsController } from './presentation/subscriptions.controller.js';

@Module({
  controllers: [SubscriptionsController],
  providers: [
    // Singleton: in-memory data must survive between requests.
    {
      provide: SubscriptionRepository,
      useClass: InMemorySubscriptionRepository,
    },
    { provide: Clock, useClass: SystemClock },
    {
      provide: SubscriptionService,
      useFactory: (subscriptions: SubscriptionRepository, clock: Clock) =>
        new SubscriptionService(subscriptions, clock, BoxCountLimit.DEFAULT),
      inject: [SubscriptionRepository, Clock],
    },
  ],
})
export class SubscriptionsModule {}
