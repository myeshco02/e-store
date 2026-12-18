import { InMemorySubscriptionRepository } from './in-memory-subscription.repository.js';
import { describeSubscriptionStore } from './subscription-store.contract.js';

describeSubscriptionStore('in memory', async () => {
  const store = new InMemorySubscriptionRepository();
  return { repository: store, queries: store };
});
