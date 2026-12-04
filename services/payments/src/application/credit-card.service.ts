const SEPARATORS = /[ -]/g;
const CARD_DIGITS = /^[0-9]{13,19}$/; // ISO/IEC 7812

export class CreditCardService {
  validateCard(cardNumber: string): boolean {
    const digits = cardNumber.replace(SEPARATORS, '');
    if (!CARD_DIGITS.test(digits)) return false;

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

  // Port of the course's C# code. In .NET, \d matches any Unicode decimal digit,
  // so each \d from the original regexes is written as [0-9] with the u flag.
  getCardType(cardNumber: string): string {
    cardNumber = cardNumber.replaceAll(' ', '').replaceAll('-', '');

    if (/^4([0-9]{12}|[0-9]{15}|[0-9]{18})$/.test(cardNumber)) return 'Visa';

    if (
      /^(5[1-5][0-9]{14}|2(22[1-9][0-9]{12}|2[3-9][0-9]{13}|[3-6][0-9]{14}|7[01][0-9]{13}|720[0-9]{12}))$/.test(
        cardNumber,
      )
    )
      return 'MasterCard';

    if (/^3[47][0-9]{13}$/.test(cardNumber)) return 'American Express';

    if (
      /^(6011[0-9]{12}|65[0-9]{14}|64[4-9][0-9]{13}|622(1(2[6-9]|[3-9][0-9])|[2-8][0-9]{2}|9([01][0-9]|2[0-5]))[0-9]{10})$/.test(
        cardNumber,
      )
    )
      return 'Discover';

    if (/^(352[89]|35[3-8][0-9])[0-9]{12}$/.test(cardNumber)) return 'JCB';

    if (/^3(0[0-5]|[68][0-9])[0-9]{11}$/.test(cardNumber)) return 'Diners Club';

    if (/^(50|5[6-9]|6[0-9])[0-9]{10,17}$/.test(cardNumber)) return 'Maestro';

    return 'Unknown';
  }
}
