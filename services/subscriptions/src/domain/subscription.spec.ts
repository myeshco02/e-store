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

const inFulfillment = (cycle = MARCH) => {
  const subscription = start();
  subscription.startFulfillment(cycle);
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
    const subscription = inFulfillment();

    // Act & Assert
    expect(() => act(subscription)).toThrow(
      expect.objectContaining({
        code: 'operation_not_allowed_in_state',
        operation,
        status: 'IN_PROGRESS',
      }),
    );
    expect(subscription.status).toBe('IN_PROGRESS');
  });

  // GWT-01
  it('finishFulfillment_withPlannedPause_pausesUntilJulyCycle', () => {
    // Arrange
    const subscription = inFulfillment(MARCH);
    subscription.planPause();

    // Act
    subscription.finishFulfillment();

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

  it('finishFulfillment_newPlanReplacesOld_appliesLatestPlan', () => {
    // Arrange
    const subscription = inFulfillment();
    subscription.planBoxCountChange(BoxCount.of(4), LIMIT);
    subscription.planCancellation();

    // Act
    subscription.finishFulfillment();

    // Assert
    expect(subscription.status).toBe('ENDED');
    expect(subscription.boxCount.value).toBe(2);
  });

  it('cancelPlannedChange_beforeShipment_returnsToActive', () => {
    // Arrange
    const subscription = inFulfillment();
    subscription.planPause();

    // Act
    subscription.cancelPlannedChange();
    subscription.finishFulfillment();

    // Assert
    expect(subscription.status).toBe('ACTIVE');
  });

  it('startFulfillment_cycleAlreadyShipped_throwsCycleAlreadyShipped', () => {
    // Arrange
    const subscription = inFulfillment(MARCH);
    subscription.finishFulfillment();

    // Act
    const act = () => subscription.startFulfillment(MARCH);

    // Assert
    expect(act).toThrow(CycleAlreadyShippedException);
    expect(act).toThrow(expect.objectContaining({ cycle: '2027-03' }));
  });

  // GWT-02
  it('resume_afterPaymentFailureWithWorkingCard_isActive', () => {
    // Arrange
    const subscription = inFulfillment(MARCH);
    subscription.recordPaymentFailure();

    // Act
    subscription.resume({ cardWorking: true });

    // Assert
    expect(subscription.status).toBe('ACTIVE');
    expect(subscription.pauseReason).toBeNull();
    expect(subscription.resumeDeadline).toBeNull();
  });

  it('resume_afterPaymentFailureWithoutWorkingCard_throwsWorkingCardRequired', () => {
    // Arrange
    const subscription = inFulfillment(MARCH);
    subscription.recordPaymentFailure();

    // Act
    const act = () => subscription.resume({ cardWorking: false });

    // Assert
    expect(act).toThrow(WorkingCardRequiredException);
    expect(subscription.status).toBe('PAUSED');
  });

  it('recordPaymentFailure_unpaidMarch_pausesUntilJune', () => {
    // Arrange
    const subscription = inFulfillment(MARCH);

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
    const subscription = inFulfillment();
    subscription.planCancellation();

    // Act
    subscription.recordPaymentFailure();

    // Assert
    expect(subscription.status).toBe('ENDED');
  });

  it('endAfterResumeDeadline_onlyAtDeadlineCycle_ends', () => {
    // Arrange
    const subscription = start();
    subscription.pause(MARCH);

    // Act
    subscription.endAfterResumeDeadline(SubscriptionCycle.of(2027, 5));
    const statusBeforeDeadline = subscription.status;
    subscription.endAfterResumeDeadline(SubscriptionCycle.of(2027, 6));

    // Assert
    expect(statusBeforeDeadline).toBe('PAUSED');
    expect(subscription.status).toBe('ENDED');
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
    const original = inFulfillment();
    original.planPause();

    // Act
    const restored = Subscription.restore(original.toSnapshot());

    // Assert
    expect(restored.toSnapshot()).toEqual(original.toSnapshot());
    expect(restored.pullEvents()).toEqual([]);
  });
});
