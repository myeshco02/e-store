import type { OnApplicationBootstrap } from '@nestjs/common';
import type { SubscriptionRepository } from '../../application/ports.js';
import { BoxCount, BoxCountLimit } from '../../domain/box-count.js';
import { CustomerId, SubscriptionId } from '../../domain/ids.js';
import { ShippingAddress, ShippingRoundNumber } from '../../domain/shipping.js';
import { Subscription } from '../../domain/subscription.js';

/** Fixed ids make the seed idempotent and easy to call in requests.http. */
export const SEED = {
  customerId: CustomerId('00000000-0000-4000-8000-0000000000c1'),
  /** Ready for commands: change box count, pause, cancel. */
  readySubscriptionId: SubscriptionId('00000000-0000-4000-8000-000000000001'),
  /** At the box count limit: one more box is rejected (box_count_limit_exceeded). */
  atLimitSubscriptionId: SubscriptionId('00000000-0000-4000-8000-000000000002'),
} as const;

const ADDRESS = ShippingAddress.of({
  recipient: 'Anna Kowalska',
  street: 'Kawowa 1',
  postalCode: '00-001',
  city: 'Warszawa',
});

/**
 * Development seed data, saved through the domain and the repository port,
 * so it works with every adapter. Adds only subscriptions that are missing.
 */
export class SubscriptionSeeder implements OnApplicationBootstrap {
  constructor(private readonly subscriptions: SubscriptionRepository) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seed();
  }

  async seed(): Promise<void> {
    await this.ensure(SEED.readySubscriptionId, 'ESPRESSO', 2);
    await this.ensure(SEED.atLimitSubscriptionId, 'FILTER', 10);
  }

  private async ensure(
    id: SubscriptionId,
    boxType: 'ESPRESSO' | 'FILTER',
    boxCount: number,
  ): Promise<void> {
    if (await this.subscriptions.findById(id)) return;
    const subscription = Subscription.start({
      id,
      customerId: SEED.customerId,
      boxType,
      boxCount: BoxCount.of(boxCount),
      boxCountLimit: BoxCountLimit.DEFAULT,
      shippingRound: ShippingRoundNumber.of(1),
      address: ADDRESS,
    });
    await this.subscriptions.save(subscription);
  }
}
