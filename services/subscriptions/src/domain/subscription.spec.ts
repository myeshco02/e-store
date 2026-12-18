import { BoxCount, BoxCountLimit } from './box-count.js';
import {
  BoxCountLimitExceededException,
  CycleAlreadyShippedException,
  OperationNotAllowedInStateException,
  WorkingCardRequiredException,
} from './exceptions/subscription-exceptions.js';
import { CustomerId, SubscriptionId } from './ids.js';
import { ShippingAddress, ShippingRoundNumber } from './shipping.js';
import { Subscription } from './subscription.js';
import { SubscriptionCycle } from './subscription-cycle.js';

const MARCH = SubscriptionCycle.of(2027, 3);
const LIMIT = BoxCountLimit.of(10);

const start = (boxes = 2) =>
  Subscription.start({
    id: SubscriptionId('sub-1'),
    customerId: CustomerId('cust-1'),
    boxType: 'ESPRESSO',
    boxCount: BoxCount.of(boxes),
    boxCountLimit: LIMIT,
    shippingRound: ShippingRoundNumber.of(2),
    address: ShippingAddress.of({
      recipient: 'Anna Nowak',
      street: 'Kawowa 1',
      postalCode: '00-001',
      city: 'Warszawa',
    }),
  });

const inRealization = (cycle = MARCH) => {
  const subscription = start();
  subscription.startRealization(cycle);
  subscription.pullEvents();
  return subscription;
};

describe('Subscription', () => {
  it('start_boxCountWithinLimit_isActiveAndRecordsStarted', () => {
    // Act
    const subscription = start(2);

    // Assert
    expect(subscription.status).toBe('ACTIVE');
    expect(subscription.boxCount.value).toBe(2);
    expect(subscription.pullEvents()).toEqual([
      { type: 'SubscriptionStarted', subscriptionId: 'sub-1' },
    ]);
  });

  it('start_boxCountAboveLimit_throwsBoxCountLimitExceeded', () => {
    // Act
    const act = () => start(11);

    // Assert
    expect(act).toThrow(BoxCountLimitExceededException);
    expect(act).toThrow(
      expect.objectContaining({
        code: 'box_count_limit_exceeded',
        requested: 11,
        limit: 10,
      }),
    );
  });

  // GWT-04
  it('changeBoxCount_activeElevenWithLimitTen_throwsAndKeepsCount', () => {
    // Arrange
    const subscription = start(2);
    subscription.pullEvents();

    // Act
    const act = () => subscription.changeBoxCount(BoxCount.of(11), LIMIT);

    // Assert
    expect(act).toThrow(BoxCountLimitExceededException);
    expect(subscription.boxCount.value).toBe(2);
    expect(subscription.pullEvents()).toEqual([]);
  });

  it('changeBoxCount_active_changesCountAtOnce', () => {
    // Arrange
    const subscription = start(2);

    // Act
    subscription.changeBoxCount(BoxCount.of(3), LIMIT);

    // Assert
    expect(subscription.boxCount.value).toBe(3);
  });

  // GWT-03 and the other forbidden operations while the cycle's boxes ship.
  it.each([
    [
      'changeBoxCount',
      (s: Subscription) => s.changeBoxCount(BoxCount.of(3), LIMIT),
    ],
    ['pause', (s: Subscription) => s.pause(MARCH)],
    ['cancel', (s: Subscription) => s.cancel()],
  ])('%s_inProgress_throwsOperationNotAllowed', (operation, act) => {
    // Arrange
    const subscription = inRealization();

    // Act & Assert
    expect(() => act(subscription)).toThrow(
      expect.objectContaining({
        code: 'operation_not_allowed_in_state',
        operation,
        status: 'IN_PROGRESS',
      }),
    );
    expect(subscription.status).toBe('IN_PROGRESS');
    expect(subscription.pullEvents()).toEqual([]);
  });

  // GWT-01
  it('finishRealization_withPlannedPause_pausesUntilJulyCycle', () => {
    // Arrange
    const subscription = inRealization(MARCH);
    subscription.planPause();

    // Act
    subscription.finishRealization();

    // Assert
    expect(subscription.status).toBe('PAUSED');
    expect(subscription.pauseReason).toBe('CUSTOMER');
    expect(subscription.lastShippedCycle?.equals(MARCH)).toBe(true);
    expect(
      subscription.resumeDeadline?.equals(SubscriptionCycle.of(2027, 7)),
    ).toBe(true);
    expect(subscription.pullEvents()).toContainEqual({
      type: 'SubscriptionPaused',
      subscriptionId: 'sub-1',
    });
  });

  it('finishRealization_newPlanReplacesOld_appliesLatestPlan', () => {
    // Arrange
    const subscription = inRealization();
    subscription.planBoxCountChange(BoxCount.of(4), LIMIT);
    subscription.planCancellation();

    // Act
    subscription.finishRealization();

    // Assert
    expect(subscription.status).toBe('ENDED');
    expect(subscription.boxCount.value).toBe(2);
  });

  it('cancelPlannedChange_plannedPause_clearsPlan', () => {
    // Arrange
    const subscription = inRealization();
    subscription.planPause();

    // Act
    subscription.cancelPlannedChange();

    // Assert
    expect(subscription.plannedChange).toBeNull();
  });

  it('finishRealization_noPlan_returnsToActive', () => {
    // Arrange
    const subscription = inRealization();

    // Act
    subscription.finishRealization();

    // Assert
    expect(subscription.status).toBe('ACTIVE');
  });

  it('finishRealization_plannedBoxCount_appliesNewCount', () => {
    // Arrange
    const subscription = inRealization();
    subscription.planBoxCountChange(BoxCount.of(4), LIMIT);

    // Act
    subscription.finishRealization();

    // Assert
    expect(subscription.status).toBe('ACTIVE');
    expect(subscription.boxCount.value).toBe(4);
  });

  it('planBoxCountChange_aboveLimit_throwsBoxCountLimitExceeded', () => {
    // Arrange
    const subscription = inRealization();

    // Act
    const act = () => subscription.planBoxCountChange(BoxCount.of(11), LIMIT);

    // Assert
    expect(act).toThrow(BoxCountLimitExceededException);
    expect(subscription.plannedChange).toBeNull();
  });

  it('startRealization_cycleAlreadyShipped_throwsCycleAlreadyShipped', () => {
    // Arrange
    const subscription = inRealization(MARCH);
    subscription.finishRealization();

    // Act
    const act = () => subscription.startRealization(MARCH);

    // Assert
    expect(act).toThrow(CycleAlreadyShippedException);
    expect(act).toThrow(expect.objectContaining({ cycle: '2027-03' }));
  });

  // GWT-02
  it('resume_afterPaymentFailureWithWorkingCard_isActive', () => {
    // Arrange
    const subscription = inRealization(MARCH);
    subscription.recordPaymentFailure();

    // Act
    subscription.resume({ cardWorking: true });

    // Assert
    expect(subscription.status).toBe('ACTIVE');
    expect(subscription.pauseReason).toBeNull();
    expect(subscription.resumeDeadline).toBeNull();
    expect(subscription.pullEvents()).toContainEqual({
      type: 'SubscriptionResumed',
      subscriptionId: 'sub-1',
    });
  });

  it('resume_afterPaymentFailureWithoutWorkingCard_throwsWorkingCardRequired', () => {
    // Arrange
    const subscription = inRealization(MARCH);
    subscription.recordPaymentFailure();

    // Act
    const act = () => subscription.resume({ cardWorking: false });

    // Assert
    expect(act).toThrow(WorkingCardRequiredException);
    expect(act).toThrow(
      expect.objectContaining({
        code: 'working_card_required',
        subscriptionId: 'sub-1',
      }),
    );
    expect(subscription.status).toBe('PAUSED');
  });

  it('recordPaymentFailure_unpaidMarch_pausesUntilJune', () => {
    // Arrange
    const subscription = inRealization(MARCH);

    // Act
    subscription.recordPaymentFailure();

    // Assert
    expect(subscription.pauseReason).toBe('PAYMENT_FAILURE');
    expect(
      subscription.resumeDeadline?.equals(SubscriptionCycle.of(2027, 6)),
    ).toBe(true);
  });

  it('recordPaymentFailure_withPlannedCancellation_ends', () => {
    // Arrange
    const subscription = inRealization();
    subscription.planCancellation();

    // Act
    subscription.recordPaymentFailure();

    // Assert
    expect(subscription.status).toBe('ENDED');
  });

  it('endAfterResumeDeadline_beforeDeadlineCycle_staysPaused', () => {
    // Arrange
    const subscription = start();
    subscription.pause(MARCH);

    // Act
    subscription.endAfterResumeDeadline(SubscriptionCycle.of(2027, 5));

    // Assert
    expect(subscription.status).toBe('PAUSED');
  });

  it('endAfterResumeDeadline_deadlineCycle_ends', () => {
    // Arrange
    const subscription = start();
    subscription.pause(MARCH);

    // Act
    subscription.endAfterResumeDeadline(SubscriptionCycle.of(2027, 6));

    // Assert
    expect(subscription.status).toBe('ENDED');
  });

  it('recordPaymentFailure_withPlannedPause_dropsPlan', () => {
    // Arrange
    const subscription = inRealization();
    subscription.planPause();

    // Act
    subscription.recordPaymentFailure();

    // Assert
    expect(subscription.pauseReason).toBe('PAYMENT_FAILURE');
    expect(subscription.plannedChange).toBeNull();
  });

  it('resume_pausedByCustomerWithoutWorkingCard_isActive', () => {
    // Arrange
    const subscription = start();
    subscription.pause(MARCH);

    // Act
    subscription.resume({ cardWorking: false });

    // Assert
    expect(subscription.status).toBe('ACTIVE');
  });

  it('cancel_paused_ends', () => {
    // Arrange
    const subscription = start();
    subscription.pause(MARCH);

    // Act
    subscription.cancel();

    // Assert
    expect(subscription.status).toBe('ENDED');
  });

  // Forbidden operations from the state diagram notes (INV-02).
  it.each([
    ['planPause', 'active', 'ACTIVE', (s: Subscription) => s.planPause()],
    [
      'cancelPlannedChange',
      'active',
      'ACTIVE',
      (s: Subscription) => s.cancelPlannedChange(),
    ],
    [
      'changeBoxCount',
      'paused',
      'PAUSED',
      (s: Subscription) => s.changeBoxCount(BoxCount.of(3), LIMIT),
    ],
    ['pause', 'paused', 'PAUSED', (s: Subscription) => s.pause(MARCH)],
    [
      'planCancellation',
      'paused',
      'PAUSED',
      (s: Subscription) => s.planCancellation(),
    ],
    [
      'resume',
      'ended',
      'ENDED',
      (s: Subscription) => s.resume({ cardWorking: true }),
    ],
  ] as const)(
    '%s_%s_throwsOperationNotAllowed',
    (operation, _state, status, act) => {
      // Arrange
      const subscription = start();
      if (status === 'PAUSED') subscription.pause(MARCH);
      if (status === 'ENDED') subscription.cancel();

      // Act & Assert
      expect(() => act(subscription)).toThrow(
        expect.objectContaining({
          code: 'operation_not_allowed_in_state',
          operation,
          status,
        }),
      );
    },
  );

  it('cancelPlannedChange_noPlan_recordsNoEvent', () => {
    // Arrange
    const subscription = inRealization();

    // Act
    subscription.cancelPlannedChange();

    // Assert
    expect(subscription.pullEvents()).toEqual([]);
  });

  it('pause_ended_throwsOperationNotAllowed', () => {
    // Arrange
    const subscription = start();
    subscription.cancel();

    // Act
    const act = () => subscription.pause(MARCH);

    // Assert
    expect(act).toThrow(OperationNotAllowedInStateException);
  });

  it('restore_snapshot_rebuildsSameStateWithoutEvents', () => {
    // Arrange
    const original = inRealization();
    original.planPause();

    // Act
    const restored = Subscription.restore(original.toSnapshot());

    // Assert
    expect(restored.toSnapshot()).toEqual(original.toSnapshot());
    expect(restored.pullEvents()).toEqual([]);
  });
});
