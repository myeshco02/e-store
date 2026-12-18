import type { CustomerId, SubscriptionId } from '../domain/ids.js';
import type { Subscription } from '../domain/subscription.js';
import type { SubscriptionView } from './subscription-view.js';

// Abstract classes, not interfaces: they double as DI tokens at runtime.

/** Write side: loads and saves the whole aggregate. */
export abstract class SubscriptionRepository {
  abstract nextId(): Promise<SubscriptionId>;
  abstract findById(id: SubscriptionId): Promise<Subscription | null>;
  abstract save(subscription: Subscription): Promise<void>;
}

/** Read side: views straight from storage, without rebuilding aggregates. */
export abstract class SubscriptionQueries {
  /** Ordered by id, so every adapter returns the same order. */
  abstract listByCustomer(customerId: CustomerId): Promise<SubscriptionView[]>;
}

export abstract class Clock {
  abstract now(): Date;
}
