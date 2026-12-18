import { randomUUID } from 'node:crypto';
import {
  SubscriptionQueries,
  SubscriptionRepository,
} from '../application/ports.js';
import {
  type SubscriptionView,
  toView,
} from '../application/subscription-view.js';
import { type CustomerId, SubscriptionId } from '../domain/ids.js';
import {
  Subscription,
  type SubscriptionSnapshot,
} from '../domain/subscription.js';

/**
 * Storage without a database (PERSISTENCE=in-memory), for both ports.
 * Keeps snapshots, so only save() changes what other requests see.
 */
export class InMemorySubscriptionRepository
  extends SubscriptionRepository
  implements SubscriptionQueries
{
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

  async listByCustomer(customerId: CustomerId): Promise<SubscriptionView[]> {
    return [...this.items.values()]
      .filter((snapshot) => snapshot.customerId === customerId)
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .map((snapshot) => toView(Subscription.restore(snapshot)));
  }
}
