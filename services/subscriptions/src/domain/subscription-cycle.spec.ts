import { InvalidSubscriptionCycleException } from './exceptions/subscription-exceptions.js';
import { SubscriptionCycle } from './subscription-cycle.js';

describe('SubscriptionCycle', () => {
  it('plus_monthsAcrossYearEnd_returnsCycleInNextYear', () => {
    // Arrange
    const november = SubscriptionCycle.of(2026, 11);

    // Act
    const march = november.plus(4);

    // Assert
    expect(march.equals(SubscriptionCycle.of(2027, 3))).toBe(true);
    expect(november.month).toBe(11);
  });

  it.each([0, 13, 2.5])('of_month%s_throwsInvalidCycle', (month) => {
    // Act
    const act = () => SubscriptionCycle.of(2026, month);

    // Assert
    expect(act).toThrow(InvalidSubscriptionCycleException);
    expect(act).toThrow(
      expect.objectContaining({ code: 'invalid_subscription_cycle', month }),
    );
  });

  it('isBefore_earlierCycle_returnsTrue', () => {
    // Arrange
    const march = SubscriptionCycle.of(2027, 3);

    // Act & Assert
    expect(SubscriptionCycle.of(2026, 12).isBefore(march)).toBe(true);
    expect(march.isBefore(march)).toBe(false);
  });
});
