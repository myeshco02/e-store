import { CreditCardService } from './credit-card.service.js';

const toFullwidthDigits = (digits: string) =>
  [...digits].map((d) => String.fromCharCode(0xff10 + Number(d))).join('');

describe('CreditCardService', () => {
  const service = new CreditCardService();

  describe('validateCard', () => {
    it.each([
      '3497 7965 8312 797',
      '345-470-784-783-010',
      '378523393817437',
      '4024-0071-6540-1778',
      '4532 2080 2150 4434',
      '4532289052809181',
      '5530016454538418',
      '5551561443896215',
      '5131208517986691',
    ])('validateCard_validTestNumber_%s_returnsTrue', (cardNumber) => {
      const result = service.validateCard(cardNumber);

      expect(result).toBe(true);
    });

    it('validateCard_numberWithSpaces_returnsTrue', () => {
      const cardNumber = '4532 2890 5280 9181';

      const result = service.validateCard(cardNumber);

      expect(result).toBe(true);
    });

    it('validateCard_numberWithDashes_returnsTrue', () => {
      const cardNumber = '4532-2890-5280-9181';

      const result = service.validateCard(cardNumber);

      expect(result).toBe(true);
    });

    it('validateCard_invalidChecksum_returnsFalse', () => {
      const cardNumber = '4532289052809182';

      const result = service.validateCard(cardNumber);

      expect(result).toBe(false);
    });

    it.each([
      ['13Digits', '4000000000006', true],
      ['19Digits', '4000000000000000006', true],
      ['12Digits', '500000000009', false],
      ['20Digits', '40000000000000000002', false],
    ])(
      'validateCard_luhnValidNumberWith%s_%s_returns_%s',
      (_length, cardNumber, expected) => {
        const result = service.validateCard(cardNumber);

        expect(result).toBe(expected);
      },
    );

    it('validateCard_numberWithLetters_returnsFalse', () => {
      const cardNumber = '4532a89052809181';

      const result = service.validateCard(cardNumber);

      expect(result).toBe(false);
    });

    it.each(['', '   '])(
      'validateCard_emptyOrWhitespace_"%s"_returnsFalse',
      (cardNumber) => {
        const result = service.validateCard(cardNumber);

        expect(result).toBe(false);
      },
    );

    it.each(['-', '- -', '----'])(
      'validateCard_onlySeparators_"%s"_returnsFalse',
      (cardNumber) => {
        const result = service.validateCard(cardNumber);

        expect(result).toBe(false);
      },
    );

    it('validateCard_nonAsciiDigits_returnsFalse', () => {
      const cardNumber = toFullwidthDigits('4532289052809186');

      const result = service.validateCard(cardNumber);

      expect(result).toBe(false);
    });
  });
});
