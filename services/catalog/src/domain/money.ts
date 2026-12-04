import { InvalidMoneyAmountException } from './domain-exception.js';

const DECIMAL_AMOUNT = /^(\d{1,8})(?:\.(\d{1,2}))?$/;
const MAX_MINOR_UNITS = 99_999_999_99; // decimal(10,2)

/** Amount in PLN stored as integer grosze (ADR-004). */
export class Money {
  private constructor(readonly minorUnits: number) {}

  static fromMinorUnits(minorUnits: number): Money {
    if (
      !Number.isSafeInteger(minorUnits) ||
      minorUnits < 0 ||
      minorUnits > MAX_MINOR_UNITS
    ) {
      throw new InvalidMoneyAmountException(String(minorUnits));
    }
    return new Money(minorUnits);
  }

  static fromDecimalString(value: string): Money {
    const match = DECIMAL_AMOUNT.exec(value);
    if (!match) throw new InvalidMoneyAmountException(value);
    const [, whole, fraction = ''] = match;
    return Money.fromMinorUnits(
      Number(whole) * 100 + Number(fraction.padEnd(2, '0')),
    );
  }

  toDecimalString(): string {
    const whole = Math.trunc(this.minorUnits / 100);
    const fraction = String(this.minorUnits % 100).padStart(2, '0');
    return `${whole}.${fraction}`;
  }

  equals(other: Money): boolean {
    return this.minorUnits === other.minorUnits;
  }
}
