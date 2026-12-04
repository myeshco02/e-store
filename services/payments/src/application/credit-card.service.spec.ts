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

  describe('getCardType', () => {
    it.each([
      ['3497 7965 8312 797', 'American Express'],
      ['345-470-784-783-010', 'American Express'],
      ['378523393817437', 'American Express'],
      ['4024-0071-6540-1778', 'Visa'],
      ['4532 2080 2150 4434', 'Visa'],
      ['4532289052809181', 'Visa'],
      ['5530016454538418', 'MasterCard'],
      ['5551561443896215', 'MasterCard'],
      ['5131208517986691', 'MasterCard'],
    ])('getCardType_testNumber_%s_returns_%s', (cardNumber, expected) => {
      const result = service.getCardType(cardNumber);

      expect(result).toBe(expected);
    });

    it.each([
      ['4000000000006', 'Visa'],
      ['4000000000000000006', 'Visa'],
    ])(
      'getCardType_visaWith13Or19Digits_%s_returns_%s',
      (cardNumber, expected) => {
        const result = service.getCardType(cardNumber);

        expect(result).toBe(expected);
      },
    );

    it.each([
      ['2221000000000009', 'MasterCard'],
      ['2223003122003222', 'MasterCard'],
      ['2720000000000005', 'MasterCard'],
      ['2721000000000004', 'Unknown'],
    ])(
      'getCardType_masterCard2SeriesRange2221To2720_%s_returns_%s',
      (cardNumber, expected) => {
        const result = service.getCardType(cardNumber);

        expect(result).toBe(expected);
      },
    );

    it.each([
      ['6011111111111117', 'Discover'],
      ['6221260000000000', 'Discover'],
      ['6221300000000004', 'Discover'],
      ['6229250000000003', 'Discover'],
    ])('getCardType_discoverPrefixes_%s_returns_%s', (cardNumber, expected) => {
      const result = service.getCardType(cardNumber);

      expect(result).toBe(expected);
    });

    it.each([
      ['3530111333300000', 'JCB'],
      ['30569309025904', 'Diners Club'],
      ['6759000000000000', 'Maestro'],
    ])('getCardType_otherIssuers_%s_returns_%s', (cardNumber, expected) => {
      const result = service.getCardType(cardNumber);

      expect(result).toBe(expected);
    });

    it.each(['1234000000004', '', 'abcd efgh ijkl mnop'])(
      'getCardType_unrecognizedNumber_"%s"_returnsUnknown',
      (cardNumber) => {
        const result = service.getCardType(cardNumber);

        expect(result).toBe('Unknown');
      },
    );

    it('getCardType_nonAsciiDigits_returnsUnknown', () => {
      const cardNumber = toFullwidthDigits('4532289052809181');

      const result = service.getCardType(cardNumber);

      expect(result).toBe('Unknown');
    });

    it('getCardType_asciiPrefixFollowedByNonAsciiDigits_returnsUnknown', () => {
      const cardNumber = '4' + toFullwidthDigits('532289052809181');

      const result = service.getCardType(cardNumber);

      expect(result).toBe('Unknown');
    });
  });
});
