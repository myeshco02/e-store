import { InvalidBoxCountException } from './exceptions/subscription-exceptions.js';

const isPositiveInteger = (value: number) =>
  Number.isSafeInteger(value) && value >= 1;

/** Liczba pakietów: how many boxes a subscription ships per cycle. */
export class BoxCount {
  private constructor(readonly value: number) {}

  static of(value: number): BoxCount {
    if (!isPositiveInteger(value)) throw new InvalidBoxCountException(value);
    return new BoxCount(value);
  }

  add(other: BoxCount): BoxCount {
    return new BoxCount(this.value + other.value);
  }

  exceeds(limit: BoxCountLimit): boolean {
    return this.value > limit.value;
  }
}

/** Limit liczby pakietów: set by the company, 10 by default. */
export class BoxCountLimit {
  static readonly DEFAULT = new BoxCountLimit(10);

  private constructor(readonly value: number) {}

  static of(value: number): BoxCountLimit {
    if (!isPositiveInteger(value)) throw new InvalidBoxCountException(value);
    return new BoxCountLimit(value);
  }
}
