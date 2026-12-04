export abstract class DomainException extends Error {
  protected constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidMoneyAmountException extends DomainException {
  constructor(readonly value: string) {
    super(
      'invalid_money_amount',
      `"${value}" is not a valid amount (0.00 to 99999999.99)`,
    );
  }
}
