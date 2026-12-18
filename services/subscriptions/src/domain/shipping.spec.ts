import { InvalidShippingAddressException } from './exceptions/subscription-exceptions.js';
import { ShippingAddress, ShippingRoundNumber } from './shipping.js';

describe('ShippingAddress', () => {
  it.each(['00001', '0-0001', 'AB-CDE', ''])(
    'of_postalCode%s_throwsInvalidShippingAddress',
    (postalCode) => {
      // Act
      const act = () =>
        ShippingAddress.of({
          recipient: 'Anna Nowak',
          street: 'Kawowa 1',
          postalCode,
          city: 'Warszawa',
        });

      // Assert
      expect(act).toThrow(InvalidShippingAddressException);
    },
  );
});

describe('ShippingRoundNumber', () => {
  it.each([0, 5, 1.5])('of_%s_throwsInvalidShippingRound', (value) => {
    // Act & Assert
    expect(() => ShippingRoundNumber.of(value)).toThrow(
      expect.objectContaining({ code: 'invalid_shipping_round', value }),
    );
  });
});
