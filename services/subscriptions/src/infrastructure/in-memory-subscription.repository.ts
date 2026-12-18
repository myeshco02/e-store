import { randomUUID } from 'node:crypto';
import { Clock, SubscriptionRepository } from '../application/ports.js';
import { SubscriptionId } from '../domain/ids.js';
import {
  Subscription,
  type SubscriptionSnapshot,
} from '../domain/subscription.js';

/** Keeps snapshots, so only save() changes what other requests see. */
export class InMemorySubscriptionRepository extends SubscriptionRepository {
  private readonly items = new Map<SubscriptionId, SubscriptionSnapshot>();

  async nextId(): Promise<SubscriptionId> {
    return SubscriptionId(randomUUID());
  }

  async findById(id: SubscriptionId): Promise<Subscription | null> {
    const snapshot = this.items.get(id);
    return snapshot ? Subscription.restore(snapshot) : null;
  }

  async save(subscription: Subscription): Promise<void> {
    this.items.set(subscription.id, subscription.toSnapshot());
  }
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
