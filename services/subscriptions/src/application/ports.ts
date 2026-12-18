import type { SubscriptionId } from '../domain/ids.js';
import type { Subscription } from '../domain/subscription.js';

// Abstract classes, not interfaces: they double as DI tokens at runtime.

export abstract class SubscriptionRepository {
  abstract nextId(): Promise<SubscriptionId>;
  abstract findById(id: SubscriptionId): Promise<Subscription | null>;
  abstract save(subscription: Subscription): Promise<void>;
}

export abstract class Clock {
  abstract now(): Date;
}
