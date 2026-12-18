import { BoxCount, type BoxCountLimit } from '../domain/box-count.js';
import { CustomerId, SubscriptionId } from '../domain/ids.js';
import {
  ShippingAddress,
  type ShippingAddressFields,
  ShippingRoundNumber,
} from '../domain/shipping.js';
import { type BoxType, Subscription } from '../domain/subscription.js';
import { SubscriptionCycle } from '../domain/subscription-cycle.js';
import { ResourceNotFoundError } from './errors.js';
import type { Clock, SubscriptionRepository } from './ports.js';

const WARSAW_MONTH = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Warsaw',
  year: 'numeric',
  month: 'numeric',
});

export type StartSubscriptionCommand = {
  readonly customerId: string;
  readonly boxType: BoxType;
  readonly boxCount: number;
  readonly shippingRound: number;
  readonly address: ShippingAddressFields;
};

/** Read model "Moja subskrypcja". */
export type SubscriptionView = {
  readonly id: string;
  readonly boxType: BoxType;
  readonly boxCount: number;
  readonly shippingRound: number;
  readonly status: Subscription['status'];
  readonly plannedChange: string | null;
  readonly resumeDeadline: string | null;
};

/** Customer use cases of Subskrypcje: load, call the aggregate, save. */
export class SubscriptionService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly clock: Clock,
    private readonly boxCountLimit: BoxCountLimit,
  ) {}

  async start(command: StartSubscriptionCommand): Promise<SubscriptionView> {
    const subscription = Subscription.start({
      id: await this.subscriptions.nextId(),
      customerId: CustomerId(command.customerId),
      boxType: command.boxType,
      boxCount: BoxCount.of(command.boxCount),
      boxCountLimit: this.boxCountLimit,
      shippingRound: ShippingRoundNumber.of(command.shippingRound),
      address: ShippingAddress.of(command.address),
    });
    await this.subscriptions.save(subscription);
    return toView(subscription);
  }

  async changeBoxCount(
    id: string,
    boxCount: number,
  ): Promise<SubscriptionView> {
    const subscription = await this.load(id);
    subscription.changeBoxCount(BoxCount.of(boxCount), this.boxCountLimit);
    await this.subscriptions.save(subscription);
    return toView(subscription);
  }

  async pause(id: string): Promise<SubscriptionView> {
    const subscription = await this.load(id);
    subscription.pause(this.currentCycle());
    await this.subscriptions.save(subscription);
    return toView(subscription);
  }

  async get(id: string): Promise<SubscriptionView> {
    return toView(await this.load(id));
  }

  private async load(id: string): Promise<Subscription> {
    const subscription = await this.subscriptions.findById(SubscriptionId(id));
    if (!subscription) throw new ResourceNotFoundError('Subscription', id);
    return subscription;
  }

  /** Cycles follow the shop's calendar month in Poland, not UTC. */
  private currentCycle(): SubscriptionCycle {
    const parts = WARSAW_MONTH.formatToParts(this.clock.now());
    const part = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value);
    return SubscriptionCycle.of(part('year'), part('month'));
  }
}

function toView(subscription: Subscription): SubscriptionView {
  return {
    id: subscription.id,
    boxType: subscription.boxType,
    boxCount: subscription.boxCount.value,
    shippingRound: subscription.shippingRound.value,
    status: subscription.status,
    plannedChange: subscription.plannedChange?.kind ?? null,
    resumeDeadline: subscription.resumeDeadline?.toString() ?? null,
  };
}
