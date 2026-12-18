import { BoxCount, BoxCountLimit } from '../../domain/box-count.js';
import { BoxCountLimitExceededException } from '../../domain/exceptions/subscription-exceptions.js';
import { InMemorySubscriptionRepository } from '../in-memory-subscription.repository.js';
import { SEED, SubscriptionSeeder } from './subscription.seeder.js';

describe('SubscriptionSeeder', () => {
  it('seed_emptyStore_savesTwoActiveSubscriptions', async () => {
    const store = new InMemorySubscriptionRepository();

    await new SubscriptionSeeder(store).seed();

    const views = await store.listByCustomer(SEED.customerId);
    expect(views.map((view) => [view.id, view.status, view.boxCount])).toEqual(
      [
        [SEED.readySubscriptionId, 'ACTIVE', 2],
        [SEED.atLimitSubscriptionId, 'ACTIVE', 10],
      ],
    );
  });

  it('seed_calledTwice_addsNoDuplicates', async () => {
    const store = new InMemorySubscriptionRepository();
    const seeder = new SubscriptionSeeder(store);
    await seeder.seed();

    await seeder.seed();

    expect(await store.listByCustomer(SEED.customerId)).toHaveLength(2);
  });

  it('seed_changedSeedSubscription_keepsTheChange', async () => {
    const store = new InMemorySubscriptionRepository();
    const seeder = new SubscriptionSeeder(store);
    await seeder.seed();
    const ready = await store.findById(SEED.readySubscriptionId);
    ready?.changeBoxCount(BoxCount.of(4), BoxCountLimit.DEFAULT);
    if (ready) await store.save(ready);

    await seeder.seed();

    const found = await store.findById(SEED.readySubscriptionId);
    expect(found?.boxCount.value).toBe(4);
  });

  it('seed_atLimitSubscription_rejectsOneMoreBox', async () => {
    const store = new InMemorySubscriptionRepository();
    await new SubscriptionSeeder(store).seed();
    const atLimit = await store.findById(SEED.atLimitSubscriptionId);

    const act = () =>
      atLimit?.changeBoxCount(BoxCount.of(11), BoxCountLimit.DEFAULT);

    expect(act).toThrow(BoxCountLimitExceededException);
  });
});
