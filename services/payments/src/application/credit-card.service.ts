export type CardType =
  | 'Visa'
  | 'MasterCard'
  | 'American Express'
  | 'Discover'
  | 'JCB'
  | 'Diners Club'
  | 'Maestro'
  | 'Unknown';

const SEPARATORS = /[ -]/g;
const CARD_DIGITS = /^[0-9]{13,19}$/; // ISO/IEC 7812

// Order matters: Maestro's 6x prefixes overlap Discover, so Discover is checked first.
const ISSUERS: ReadonlyArray<readonly [CardType, RegExp]> = [
  ['Visa', /^4([0-9]{12}|[0-9]{15}|[0-9]{18})$/],
  [
    'MasterCard',
    /^(5[1-5][0-9]{14}|2(22[1-9][0-9]{12}|2[3-9][0-9]{13}|[3-6][0-9]{14}|7[01][0-9]{13}|720[0-9]{12}))$/,
  ],
  ['American Express', /^3[47][0-9]{13}$/],
  [
    'Discover',
    /^(6011[0-9]{12}|65[0-9]{14}|64[4-9][0-9]{13}|622(1(2[6-9]|[3-9][0-9])|[2-8][0-9]{2}|9([01][0-9]|2[0-5]))[0-9]{10})$/,
  ],
  ['JCB', /^(352[89]|35[3-8][0-9])[0-9]{12}$/],
  ['Diners Club', /^3(0[0-5]|[68][0-9])[0-9]{11}$/],
  ['Maestro', /^(50|5[6-9]|6[0-9])[0-9]{10,17}$/],
];

const stripSeparators = (cardNumber: string) =>
  cardNumber.replace(SEPARATORS, '');

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let alternate = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);

    if (alternate) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    alternate = !alternate;
  }

  return sum % 10 === 0;
}

export class CreditCardService {
  validateCard(cardNumber: string): boolean {
    const digits = stripSeparators(cardNumber);
    return CARD_DIGITS.test(digits) && passesLuhn(digits);
  }

  getCardType(cardNumber: string): CardType {
    const digits = stripSeparators(cardNumber);
    return (
      ISSUERS.find(([, pattern]) => pattern.test(digits))?.[0] ?? 'Unknown'
    );
  }
}
