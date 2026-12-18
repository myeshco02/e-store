import {
  InvalidShippingAddressException,
  InvalidShippingRoundException,
} from './exceptions/subscription-exceptions.js';

const POSTAL_CODE = /^\d{2}-\d{3}$/;

export type ShippingAddressFields = {
  readonly recipient: string;
  readonly street: string;
  readonly postalCode: string;
  readonly city: string;
};

/** Adres dostawy: each subscription has its own. */
export class ShippingAddress {
  private constructor(readonly fields: ShippingAddressFields) {}

  static of(fields: ShippingAddressFields): ShippingAddress {
    for (const [name, value] of Object.entries(fields)) {
      if (value.trim() === '') throw new InvalidShippingAddressException(name);
    }
    if (!POSTAL_CODE.test(fields.postalCode)) {
      throw new InvalidShippingAddressException('postalCode');
    }
    return new ShippingAddress({ ...fields });
  }
}

/** Tura subskrypcji: shipping week of the month, chosen once. */
export class ShippingRoundNumber {
  private constructor(readonly value: 1 | 2 | 3 | 4) {}

  static of(value: number): ShippingRoundNumber {
    if (value !== 1 && value !== 2 && value !== 3 && value !== 4) {
      throw new InvalidShippingRoundException(value);
    }
    return new ShippingRoundNumber(value);
  }
}
