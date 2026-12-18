import type { SubscriptionSnapshot } from '../../domain/subscription.js';
import type { Subscription as SubscriptionRow } from './generated/client.js';

type CycleData = { readonly year: number; readonly month: number };

/** The only place where the domain snapshot meets the database row (ADR-002). */
export function toRow(snapshot: SubscriptionSnapshot): SubscriptionRow {
  const plan = snapshot.plannedChange;
  return {
    id: snapshot.id,
    customerId: snapshot.customerId,
    boxType: snapshot.boxType,
    boxCount: snapshot.boxCount,
    shippingRound: snapshot.shippingRound,
    ...snapshot.address,
    status: snapshot.status,
    pauseReason: snapshot.pauseReason,
    resumeDeadline: toDate(snapshot.resumeDeadline),
    lastShippedCycle: toDate(snapshot.lastShippedCycle),
    realizationCycle: toDate(snapshot.realizationCycle),
    plannedChangeKind: plan?.kind ?? null,
    plannedChangeBoxCount: plan?.kind === 'BOX_COUNT' ? plan.boxCount : null,
  };
}

export function toSnapshot(row: SubscriptionRow): SubscriptionSnapshot {
  return {
    id: row.id,
    customerId: row.customerId,
    boxType: row.boxType,
    boxCount: row.boxCount,
    shippingRound: row.shippingRound,
    address: {
      recipient: row.recipient,
      street: row.street,
      postalCode: row.postalCode,
      city: row.city,
    },
    status: row.status,
    pauseReason: row.pauseReason,
    resumeDeadline: toCycle(row.resumeDeadline),
    lastShippedCycle: toCycle(row.lastShippedCycle),
    realizationCycle: toCycle(row.realizationCycle),
    plannedChange: toPlannedChange(row),
  };
}

/** A cycle is a month; the DATE column holds its first day. */
function toDate(cycle: CycleData | null): Date | null {
  return cycle && new Date(Date.UTC(cycle.year, cycle.month - 1, 1));
}

function toCycle(date: Date | null): CycleData | null {
  return date && { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

function toPlannedChange(
  row: SubscriptionRow,
): SubscriptionSnapshot['plannedChange'] {
  switch (row.plannedChangeKind) {
    case null:
      return null;
    case 'BOX_COUNT':
      if (row.plannedChangeBoxCount === null) {
        throw new Error(
          `Subscription ${row.id} has a planned box count change without a planned box count`,
        );
      }
      return { kind: 'BOX_COUNT', boxCount: row.plannedChangeBoxCount };
    default:
      return { kind: row.plannedChangeKind };
  }
}
