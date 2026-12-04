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
  // so each \d from the original regexes is written as \p{Nd} with the u flag.
  getCardType(cardNumber: string): string {
    cardNumber = cardNumber.replaceAll(' ', '').replaceAll('-', '');

    if (/^4(\p{Nd}{12}|\p{Nd}{15}|\p{Nd}{18})$/u.test(cardNumber))
      return 'Visa';

    if (
      /^(5[1-5]\p{Nd}{14}|2(22[1-9]\p{Nd}{12}|2[3-9]\p{Nd}{13}|[3-6]\p{Nd}{14}|7[01]\p{Nd}{13}|720\p{Nd}{12}))$/u.test(
        cardNumber,
      )
    )
      return 'MasterCard';

    if (/^3[47]\p{Nd}{13}$/u.test(cardNumber)) return 'American Express';

    if (
      /^(6011\p{Nd}{12}|65\p{Nd}{14}|64[4-9]\p{Nd}{13}|622(1(2[6-9]|[3-9]\p{Nd})|[2-8]\p{Nd}{2}|9([01]\p{Nd}|2[0-5]))\p{Nd}{10})$/u.test(
        cardNumber,
      )
    )
      return 'Discover';

    if (/^(352[89]|35[3-8]\p{Nd})\p{Nd}{12}$/u.test(cardNumber)) return 'JCB';

    if (/^3(0[0-5]|[68]\p{Nd})\p{Nd}{11}$/u.test(cardNumber))
      return 'Diners Club';

    if (/^(50|5[6-9]|6\p{Nd})\p{Nd}{10,17}$/u.test(cardNumber))
      return 'Maestro';

    return 'Unknown';
  }
}
