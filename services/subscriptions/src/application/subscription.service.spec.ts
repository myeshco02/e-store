import { BoxCountLimit } from '../domain/box-count.js';
import {
  BoxCountLimitExceededException,
  OperationNotAllowedInStateException,
} from '../domain/exceptions/subscription-exceptions.js';
import { SubscriptionId } from '../domain/ids.js';
import {
  Subscription,
  type SubscriptionSnapshot,
} from '../domain/subscription.js';
import { ResourceNotFoundError } from './errors.js';
import { Clock, SubscriptionRepository } from './ports.js';
import {
  type StartSubscriptionCommand,
  SubscriptionService,
} from './subscription.service.js';

/** Stores snapshots, so a change without save() is not visible. */
class FakeSubscriptionRepository extends SubscriptionRepository {
  readonly stored = new Map<string, SubscriptionSnapshot>();
  saves = 0;

  async nextId() {
    return SubscriptionId(`sub-${this.stored.size + 1}`);
  }
  async findById(id: SubscriptionId) {
    const snapshot = this.stored.get(id);
    return snapshot ? Subscription.restore(snapshot) : null;
  }
  async save(subscription: Subscription) {
    this.saves += 1;
    this.stored.set(subscription.id, subscription.toSnapshot());
  }
}

class FixedClock extends Clock {
  constructor(private readonly instant = '2027-03-10T10:00:00Z') {
    super();
  }
  now() {
    return new Date(this.instant);
  }
}

const command: StartSubscriptionCommand = {
  customerId: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
  boxType: 'ESPRESSO',
  boxCount: 2,
  shippingRound: 2,
  address: {
    recipient: 'Anna Nowak',
    street: 'Kawowa 1',
    postalCode: '00-001',
    city: 'Warszawa',
  },
};

const setup = (clock = new FixedClock()) => {
  const repository = new FakeSubscriptionRepository();
  const service = new SubscriptionService(
    repository,
    clock,
    BoxCountLimit.DEFAULT,
  );
  return { repository, service };
};

describe('SubscriptionService', () => {
  it('start_validCommand_savesActiveSubscriptionAndReturnsView', async () => {
    // Arrange
    const { repository, service } = setup();

    // Act
    const view = await service.start(command);

    // Assert
    expect(view).toMatchObject({ id: 'sub-1', status: 'ACTIVE', boxCount: 2 });
    expect(repository.stored.get('sub-1')?.status).toBe('ACTIVE');
  });

  it('changeBoxCount_existingSubscription_savesNewCount', async () => {
    // Arrange
    const { repository, service } = setup();
    const { id } = await service.start(command);

    // Act
    const view = await service.changeBoxCount(id, 3);

    // Assert
    expect(view.boxCount).toBe(3);
    expect(repository.stored.get(id)?.boxCount).toBe(3);
  });

  it('changeBoxCount_aboveLimit_throwsAndSavesNothing', async () => {
    // Arrange
    const { repository, service } = setup();
    const { id } = await service.start(command);
    const savesBefore = repository.saves;

    // Act
    const act = service.changeBoxCount(id, 11);

    // Assert
    await expect(act).rejects.toThrow(BoxCountLimitExceededException);
    expect(repository.saves).toBe(savesBefore);
    expect(repository.stored.get(id)?.boxCount).toBe(2);
  });

  it('changeBoxCount_unknownSubscription_throwsNotFoundAndSavesNothing', async () => {
    // Arrange
    const { repository, service } = setup();

    // Act
    const act = service.changeBoxCount('missing', 3);

    // Assert
    await expect(act).rejects.toThrow(ResourceNotFoundError);
    expect(repository.saves).toBe(0);
  });

  it('pause_activeSubscription_savesPauseWithDeadlineFromClock', async () => {
    // Arrange
    const { repository, service } = setup();
    const { id } = await service.start(command);

    // Act
    const view = await service.pause(id);

    // Assert
    expect(view).toMatchObject({ status: 'PAUSED', resumeDeadline: '2027-06' });
    expect(repository.stored.get(id)?.status).toBe('PAUSED');
  });

  it('pause_firstHourOfAprilInWarsaw_countsAprilAsFirstSkippedCycle', async () => {
    // Arrange: 31 March 22:30 UTC is already 1 April in Poland.
    const { service } = setup(new FixedClock('2027-03-31T22:30:00Z'));
    const { id } = await service.start(command);

    // Act
    const view = await service.pause(id);

    // Assert
    expect(view.resumeDeadline).toBe('2027-07');
  });

  it('cancel_activeSubscription_savesEndedSubscription', async () => {
    // Arrange
    const { repository, service } = setup();
    const { id } = await service.start(command);

    // Act
    const view = await service.cancel(id);

    // Assert
    expect(view.status).toBe('ENDED');
    expect(repository.stored.get(id)?.status).toBe('ENDED');
  });

  it('cancel_endedSubscription_throwsAndSavesNothing', async () => {
    // Arrange
    const { repository, service } = setup();
    const { id } = await service.start(command);
    await service.cancel(id);
    const savesBefore = repository.saves;

    // Act
    const act = service.cancel(id);

    // Assert
    await expect(act).rejects.toThrow(OperationNotAllowedInStateException);
    expect(repository.saves).toBe(savesBefore);
  });

  it('get_unknownSubscription_throwsNotFound', async () => {
    // Arrange
    const { service } = setup();

    // Act & Assert
    await expect(service.get('missing')).rejects.toThrow(ResourceNotFoundError);
  });
});
