import type { BoxType, Subscription } from '../domain/subscription.js';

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

export function toView(subscription: Subscription): SubscriptionView {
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
