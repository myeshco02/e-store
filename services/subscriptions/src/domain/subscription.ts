import { BoxCount, type BoxCountLimit } from './box-count.js';
import {
  BoxCountLimitExceededException,
  CycleAlreadyShippedException,
  OperationNotAllowedInStateException,
  WorkingCardRequiredException,
} from './exceptions/subscription-exceptions.js';
import { CustomerId, SubscriptionId } from './ids.js';
import {
  ShippingAddress,
  type ShippingAddressFields,
  ShippingRoundNumber,
} from './shipping.js';
import { SubscriptionCycle } from './subscription-cycle.js';

export type BoxType = 'ESPRESSO' | 'FILTER';
export type SubscriptionStatus = 'ACTIVE' | 'IN_PROGRESS' | 'PAUSED' | 'ENDED';
export type PauseReason = 'CUSTOMER' | 'PAYMENT_FAILURE';

/** Zaplanowana zmiana: at most one, applied when the shipment leaves. */
export type PlannedChange =
  | { readonly kind: 'BOX_COUNT'; readonly boxCount: BoxCount }
  | { readonly kind: 'PAUSE' }
  | { readonly kind: 'CANCELLATION' };

export type SubscriptionEvent = {
  readonly type:
    | 'SubscriptionStarted'
    | 'BoxCountChanged'
    | 'ChangePlanned'
    | 'PlannedChangeCancelled'
    | 'RealizationStarted'
    | 'RealizationFinished'
    | 'SubscriptionPaused'
    | 'SubscriptionResumed'
    | 'SubscriptionEnded';
  readonly subscriptionId: SubscriptionId;
};

type CycleData = { readonly year: number; readonly month: number };

/** Plain data for the repository; carries no rules. */
export type SubscriptionSnapshot = {
  readonly id: string;
  readonly customerId: string;
  readonly boxType: BoxType;
  readonly boxCount: number;
  readonly shippingRound: number;
  readonly address: ShippingAddressFields;
  readonly status: SubscriptionStatus;
  readonly pauseReason: PauseReason | null;
  readonly resumeDeadline: CycleData | null;
  readonly lastShippedCycle: CycleData | null;
  readonly realizationCycle: CycleData | null;
  readonly plannedChange:
    | { readonly kind: 'BOX_COUNT'; readonly boxCount: number }
    | { readonly kind: 'PAUSE' }
    | { readonly kind: 'CANCELLATION' }
    | null;
};

export type StartSubscription = {
  readonly id: SubscriptionId;
  readonly customerId: CustomerId;
  readonly boxType: BoxType;
  readonly boxCount: BoxCount;
  readonly boxCountLimit: BoxCountLimit;
  readonly shippingRound: ShippingRoundNumber;
  readonly address: ShippingAddress;
};

/** Months a subscription may stay paused (resume deadline in the 4th). */
const MAX_PAUSED_CYCLES = 3;

const cycleData = (cycle: SubscriptionCycle | null): CycleData | null =>
  cycle && { year: cycle.year, month: cycle.month };
const cycleOf = (data: CycleData | null): SubscriptionCycle | null =>
  data && SubscriptionCycle.of(data.year, data.month);

/**
 * Subskrypcja: aggregate root. State machine in
 * docs/architecture/stateDiagram-subscription.md, invariants INV-01..04.
 */
export class Subscription {
  #boxCount: BoxCount;
  #status: SubscriptionStatus;
  #pauseReason: PauseReason | null = null;
  #resumeDeadline: SubscriptionCycle | null = null;
  #lastShippedCycle: SubscriptionCycle | null = null;
  #realizationCycle: SubscriptionCycle | null = null;
  #plannedChange: PlannedChange | null = null;
  #events: SubscriptionEvent[] = [];

  private constructor(
    readonly id: SubscriptionId,
    readonly customerId: CustomerId,
    readonly boxType: BoxType,
    readonly shippingRound: ShippingRoundNumber,
    readonly address: ShippingAddress,
    boxCount: BoxCount,
    status: SubscriptionStatus,
  ) {
    this.#boxCount = boxCount;
    this.#status = status;
  }

  /** Załóż subskrypcję: checks INV-01; box type and round never change later. */
  static start(input: StartSubscription): Subscription {
    Subscription.ensureWithinLimit(input.boxCount, input.boxCountLimit);
    const subscription = new Subscription(
      input.id,
      input.customerId,
      input.boxType,
      input.shippingRound,
      input.address,
      input.boxCount,
      'ACTIVE',
    );
    subscription.record('SubscriptionStarted');
    return subscription;
  }

  /** Rebuilds a stored subscription without checking rules or recording events. */
  static restore(snapshot: SubscriptionSnapshot): Subscription {
    const subscription = new Subscription(
      SubscriptionId(snapshot.id),
      CustomerId(snapshot.customerId),
      snapshot.boxType,
      ShippingRoundNumber.of(snapshot.shippingRound),
      ShippingAddress.of(snapshot.address),
      BoxCount.of(snapshot.boxCount),
      snapshot.status,
    );
    subscription.#pauseReason = snapshot.pauseReason;
    subscription.#resumeDeadline = cycleOf(snapshot.resumeDeadline);
    subscription.#lastShippedCycle = cycleOf(snapshot.lastShippedCycle);
    subscription.#realizationCycle = cycleOf(snapshot.realizationCycle);
    const plan = snapshot.plannedChange;
    subscription.#plannedChange =
      plan?.kind === 'BOX_COUNT'
        ? { kind: 'BOX_COUNT', boxCount: BoxCount.of(plan.boxCount) }
        : plan;
    return subscription;
  }

  get status(): SubscriptionStatus {
    return this.#status;
  }
  get boxCount(): BoxCount {
    return this.#boxCount;
  }
  get pauseReason(): PauseReason | null {
    return this.#pauseReason;
  }
  get resumeDeadline(): SubscriptionCycle | null {
    return this.#resumeDeadline;
  }
  get lastShippedCycle(): SubscriptionCycle | null {
    return this.#lastShippedCycle;
  }
  get plannedChange(): PlannedChange | null {
    return this.#plannedChange;
  }

  // Customer commands, Aktywna.

  changeBoxCount(count: BoxCount, limit: BoxCountLimit): void {
    this.ensureStatus('changeBoxCount', 'ACTIVE');
    Subscription.ensureWithinLimit(count, limit);
    this.#boxCount = count;
    this.record('BoxCountChanged');
  }

  /** Wstrzymaj subskrypcję; `currentCycle` decides the first skipped cycle. */
  pause(currentCycle: SubscriptionCycle): void {
    this.ensureStatus('pause', 'ACTIVE');
    const shipped = this.#lastShippedCycle;
    const firstSkipped =
      shipped && !shipped.isBefore(currentCycle)
        ? shipped.plus(1)
        : currentCycle;
    this.pauseFrom(firstSkipped, 'CUSTOMER');
  }

  /** Zrezygnuj z subskrypcji. */
  cancel(): void {
    this.ensureStatus('cancel', 'ACTIVE', 'PAUSED');
    this.end();
  }

  // Customer commands, W realizacji: only plans.

  planBoxCountChange(count: BoxCount, limit: BoxCountLimit): void {
    this.ensureStatus('planBoxCountChange', 'IN_PROGRESS');
    Subscription.ensureWithinLimit(count, limit);
    this.plan({ kind: 'BOX_COUNT', boxCount: count });
  }

  planPause(): void {
    this.ensureStatus('planPause', 'IN_PROGRESS');
    this.plan({ kind: 'PAUSE' });
  }

  planCancellation(): void {
    this.ensureStatus('planCancellation', 'IN_PROGRESS');
    this.plan({ kind: 'CANCELLATION' });
  }

  /** Cofnij zaplanowaną zmianę. */
  cancelPlannedChange(): void {
    this.ensureStatus('cancelPlannedChange', 'IN_PROGRESS');
    if (!this.#plannedChange) return;
    this.#plannedChange = null;
    this.record('PlannedChangeCancelled');
  }

  // Commands issued by policies.

  /** Rozpocznij realizację, after "Zamknięto zmiany w turze" (INV-03). */
  startRealization(cycle: SubscriptionCycle): void {
    this.ensureStatus('startRealization', 'ACTIVE');
    const shipped = this.#lastShippedCycle;
    if (shipped && !shipped.isBefore(cycle)) {
      throw new CycleAlreadyShippedException(cycle.toString());
    }
    this.#realizationCycle = cycle;
    this.#status = 'IN_PROGRESS';
    this.record('RealizationStarted');
  }

  /** Zakończ realizację, after "Nadano przesyłkę": applies the plan. */
  finishRealization(): void {
    this.ensureStatus('finishRealization', 'IN_PROGRESS');
    const shipped = this.requireRealizationCycle();
    const plan = this.#plannedChange;
    this.#lastShippedCycle = shipped;
    this.#realizationCycle = null;
    this.#plannedChange = null;
    this.#status = 'ACTIVE';
    this.record('RealizationFinished');

    if (plan?.kind === 'BOX_COUNT') {
      this.#boxCount = plan.boxCount;
      this.record('BoxCountChanged');
    } else if (plan?.kind === 'PAUSE') {
      this.pauseFrom(shipped.plus(1), 'CUSTOMER');
    } else if (plan?.kind === 'CANCELLATION') {
      this.end();
    }
  }

  /** Odnotuj brak płatności, after the third rejected payment. */
  recordPaymentFailure(): void {
    this.ensureStatus('recordPaymentFailure', 'IN_PROGRESS');
    const unpaid = this.requireRealizationCycle();
    const plannedCancellation = this.#plannedChange?.kind === 'CANCELLATION';
    this.#realizationCycle = null;
    this.#plannedChange = null;
    if (plannedCancellation) this.end();
    else this.pauseFrom(unpaid, 'PAYMENT_FAILURE');
  }

  /** Wznów subskrypcję; the card check comes from Payments (INV-04). */
  resume(card: { readonly cardWorking: boolean }): void {
    this.ensureStatus('resume', 'PAUSED');
    if (this.#pauseReason === 'PAYMENT_FAILURE' && !card.cardWorking) {
      throw new WorkingCardRequiredException(this.id);
    }
    this.#status = 'ACTIVE';
    this.#pauseReason = null;
    this.#resumeDeadline = null;
    this.record('SubscriptionResumed');
  }

  /** Zakończ po terminie wznowienia; ignored before the deadline cycle. */
  endAfterResumeDeadline(cycle: SubscriptionCycle): void {
    this.ensureStatus('endAfterResumeDeadline', 'PAUSED');
    const deadline = this.#resumeDeadline;
    if (!deadline)
      throw new Error(`Paused subscription ${this.id} has no resume deadline`);
    if (cycle.isBefore(deadline)) return;
    this.end();
  }

  /** Returns and clears the events recorded since the last call. */
  pullEvents(): ReadonlyArray<SubscriptionEvent> {
    const events = this.#events;
    this.#events = [];
    return events;
  }

  toSnapshot(): SubscriptionSnapshot {
    const plan = this.#plannedChange;
    return {
      id: this.id,
      customerId: this.customerId,
      boxType: this.boxType,
      boxCount: this.#boxCount.value,
      shippingRound: this.shippingRound.value,
      address: this.address.fields,
      status: this.#status,
      pauseReason: this.#pauseReason,
      resumeDeadline: cycleData(this.#resumeDeadline),
      lastShippedCycle: cycleData(this.#lastShippedCycle),
      realizationCycle: cycleData(this.#realizationCycle),
      plannedChange:
        plan?.kind === 'BOX_COUNT'
          ? { kind: 'BOX_COUNT', boxCount: plan.boxCount.value }
          : plan,
    };
  }

  private static ensureWithinLimit(count: BoxCount, limit: BoxCountLimit) {
    if (count.exceeds(limit)) {
      throw new BoxCountLimitExceededException(count.value, limit.value);
    }
  }

  private ensureStatus(operation: string, ...allowed: SubscriptionStatus[]) {
    if (!allowed.includes(this.#status)) {
      throw new OperationNotAllowedInStateException(operation, this.#status);
    }
  }

  /** Guards against an inconsistent snapshot before any state changes. */
  private requireRealizationCycle(): SubscriptionCycle {
    const cycle = this.#realizationCycle;
    if (!cycle)
      throw new Error(
        `Subscription ${this.id} in progress has no realization cycle`,
      );
    return cycle;
  }

  private plan(change: PlannedChange) {
    this.#plannedChange = change;
    this.record('ChangePlanned');
  }

  private pauseFrom(firstSkipped: SubscriptionCycle, reason: PauseReason) {
    this.#status = 'PAUSED';
    this.#pauseReason = reason;
    this.#resumeDeadline = firstSkipped.plus(MAX_PAUSED_CYCLES);
    this.record('SubscriptionPaused');
  }

  private end() {
    this.#status = 'ENDED';
    this.#pauseReason = null;
    this.#resumeDeadline = null;
    this.#plannedChange = null;
    this.record('SubscriptionEnded');
  }

  private record(type: SubscriptionEvent['type']) {
    this.#events.push({ type, subscriptionId: this.id });
  }
}
