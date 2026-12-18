import { DomainException } from './domain-exception.js';

// Value object validation.

export class InvalidBoxCountException extends DomainException {
  constructor(readonly value: number) {
    super('invalid_box_count', `${value} is not a valid box count`);
  }
}

export class InvalidSubscriptionCycleException extends DomainException {
  constructor(
    readonly year: number,
    readonly month: number,
  ) {
    super(
      'invalid_subscription_cycle',
      `${year}-${month} is not a valid subscription cycle`,
    );
  }
}
