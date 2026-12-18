import { InvalidSubscriptionCycleException } from './exceptions/subscription-exceptions.js';

/** Cykl miesięczny: one month of a subscription's rhythm. */
export class SubscriptionCycle {
  private constructor(
    readonly year: number,
    readonly month: number,
  ) {}

  static of(year: number, month: number): SubscriptionCycle {
    if (
      !Number.isSafeInteger(year) ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      throw new InvalidSubscriptionCycleException(year, month);
    }
    return new SubscriptionCycle(year, month);
  }

  plus(months: number): SubscriptionCycle {
    const index = this.index + months;
    return new SubscriptionCycle(Math.floor(index / 12), (index % 12) + 1);
  }

  isBefore(other: SubscriptionCycle): boolean {
    return this.index < other.index;
  }

  equals(other: SubscriptionCycle): boolean {
    return this.index === other.index;
  }

  toString(): string {
    return `${this.year}-${String(this.month).padStart(2, '0')}`;
  }

  private get index(): number {
    return this.year * 12 + this.month - 1;
  }
}
