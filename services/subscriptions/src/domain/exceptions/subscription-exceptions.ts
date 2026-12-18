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

export class InvalidShippingAddressException extends DomainException {
  constructor(readonly field: string) {
    super(
      'invalid_shipping_address',
      `Shipping address field "${field}" is invalid`,
    );
  }
}

export class InvalidShippingRoundException extends DomainException {
  constructor(readonly value: number) {
    super('invalid_shipping_round', `${value} is not a shipping round (1-4)`);
  }
}

// Invariants (docs/architecture/aggregates-and-invariants.md).

/** INV-01 */
export class BoxCountLimitExceededException extends DomainException {
  constructor(
    readonly requested: number,
    readonly limit: number,
  ) {
    super(
      'box_count_limit_exceeded',
      `${requested} boxes exceed the limit of ${limit} per subscription`,
    );
  }
}

/** INV-02 */
export class OperationNotAllowedInStateException extends DomainException {
  constructor(
    readonly operation: string,
    readonly status: string,
  ) {
    super(
      'operation_not_allowed_in_state',
      `${operation} is not allowed while the subscription is ${status}`,
    );
  }
}

/** INV-03 */
export class CycleAlreadyShippedException extends DomainException {
  constructor(readonly cycle: string) {
    super(
      'cycle_already_shipped',
      `Boxes for cycle ${cycle} were already shipped`,
    );
  }
}

/** INV-04 */
export class WorkingCardRequiredException extends DomainException {
  constructor(readonly subscriptionId: string) {
    super(
      'working_card_required',
      `Subscription ${subscriptionId} paused for a failed payment needs a working card to resume`,
    );
  }
}
