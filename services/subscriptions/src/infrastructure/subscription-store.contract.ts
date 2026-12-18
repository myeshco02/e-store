import type {
  SubscriptionQueries,
  SubscriptionRepository,
} from '../application/ports.js';
import { BoxCount, BoxCountLimit } from '../domain/box-count.js';
import { CustomerId, type SubscriptionId } from '../domain/ids.js';
import { ShippingAddress, ShippingRoundNumber } from '../domain/shipping.js';
import {
  Subscription,
  type SubscriptionSnapshot,
} from '../domain/subscription.js';
import { SubscriptionCycle } from '../domain/subscription-cycle.js';

export type SubscriptionStore = {
  readonly repository: SubscriptionRepository;
  readonly queries: SubscriptionQueries;
};

const ANNA = CustomerId('0b7e5d0c-2f44-4e71-8f39-1c2d3e4f5a6b');
const PIOTR = CustomerId('5c9d8e7f-1a2b-4c3d-8e4f-5a6b7c8d9e0f');

const start = (id: SubscriptionId, customerId = ANNA, boxCount = 2) =>
  Subscription.start({
    id,
    customerId,
    boxType: 'ESPRESSO',
    boxCount: BoxCount.of(boxCount),
    boxCountLimit: BoxCountLimit.DEFAULT,
    shippingRound: ShippingRoundNumber.of(2),
    address: ShippingAddress.of({
      recipient: 'Anna Kowalska',
      street: 'Długa 1',
      postalCode: '00-001',
      city: 'Warszawa',
    }),
  });

/** Every state and optional field the mapper must keep. */
const states: [string, Partial<SubscriptionSnapshot>][] = [
  ['Active', {}],
  [
    'PausedByCustomer',
    {
      status: 'PAUSED',
      pauseReason: 'CUSTOMER',
      resumeDeadline: { year: 2027, month: 3 },
    },
  ],
  [
    'PausedAfterPaymentFailure',
    {
      status: 'PAUSED',
      pauseReason: 'PAYMENT_FAILURE',
      resumeDeadline: { year: 2027, month: 4 },
      lastShippedCycle: { year: 2026, month: 12 },
    },
  ],
  [
    'InProgressWithPlannedBoxCount',
    {
      boxType: 'FILTER',
      status: 'IN_PROGRESS',
      realizationCycle: { year: 2027, month: 1 },
      lastShippedCycle: { year: 2026, month: 12 },
      plannedChange: { kind: 'BOX_COUNT', boxCount: 5 },
    },
  ],
  [
    'InProgressWithPlannedPause',
    {
      status: 'IN_PROGRESS',
      realizationCycle: { year: 2027, month: 1 },
      plannedChange: { kind: 'PAUSE' },
    },
  ],
  [
    'InProgressWithPlannedCancellation',
    {
      status: 'IN_PROGRESS',
      realizationCycle: { year: 2027, month: 1 },
      plannedChange: { kind: 'CANCELLATION' },
    },
  ],
  ['Ended', { status: 'ENDED', lastShippedCycle: { year: 2026, month: 12 } }],
];

/**
 * Behaviour every adapter of the Subskrypcje ports must share. Runs against
 * the in-memory adapter in unit tests and against PostgreSQL in integration tests.
 */
export function describeSubscriptionStore(
  name: string,
  createStore: () => Promise<SubscriptionStore>,
): void {
  describe(`${name}: subscription store contract`, () => {
    let store: SubscriptionStore;
    beforeEach(async () => {
      store = await createStore();
    });

    it('findById_unknownId_returnsNull', async () => {
      const id = await store.repository.nextId();

      const found = await store.repository.findById(id);

      expect(found).toBeNull();
    });

    it.each(states)('findById_saved%s_returnsSameState', async (_, state) => {
      const id = await store.repository.nextId();
      const snapshot = { ...start(id).toSnapshot(), ...state };
      await store.repository.save(Subscription.restore(snapshot));

      const found = await store.repository.findById(id);

      expect(found?.toSnapshot()).toEqual(snapshot);
    });

    it('save_existingSubscription_overwritesState', async () => {
      const subscription = start(await store.repository.nextId());
      await store.repository.save(subscription);
      subscription.changeBoxCount(BoxCount.of(5), BoxCountLimit.DEFAULT);

      await store.repository.save(subscription);
      const found = await store.repository.findById(subscription.id);

      expect(found?.boxCount.value).toBe(5);
    });

    it('nextId_calledTwice_returnsDifferentIds', async () => {
      const first = await store.repository.nextId();

      const second = await store.repository.nextId();

      expect(second).not.toBe(first);
    });

    it('listByCustomer_twoCustomers_returnsOnlyGivenCustomersViewsById', async () => {
      const [firstId, secondId] = [
        await store.repository.nextId(),
        await store.repository.nextId(),
      ].sort();
      const paused = start(secondId!, ANNA, 3);
      paused.pause(SubscriptionCycle.of(2027, 3));
      await store.repository.save(paused);
      await store.repository.save(start(firstId!, ANNA));
      await store.repository.save(
        start(await store.repository.nextId(), PIOTR),
      );

      const views = await store.queries.listByCustomer(ANNA);

      expect(views).toEqual([
        {
          id: firstId,
          boxType: 'ESPRESSO',
          boxCount: 2,
          shippingRound: 2,
          status: 'ACTIVE',
          plannedChange: null,
          resumeDeadline: null,
        },
        {
          id: secondId,
          boxType: 'ESPRESSO',
          boxCount: 3,
          shippingRound: 2,
          status: 'PAUSED',
          plannedChange: null,
          resumeDeadline: '2027-06',
        },
      ]);
    });

    it('listByCustomer_plannedChange_returnsItsKind', async () => {
      const id = await store.repository.nextId();
      const snapshot = {
        ...start(id).toSnapshot(),
        status: 'IN_PROGRESS' as const,
        realizationCycle: { year: 2027, month: 1 },
        plannedChange: { kind: 'PAUSE' as const },
      };
      await store.repository.save(Subscription.restore(snapshot));

      const [view] = await store.queries.listByCustomer(ANNA);

      expect(view).toMatchObject({
        status: 'IN_PROGRESS',
        plannedChange: 'PAUSE',
      });
    });
  });
}
