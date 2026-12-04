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

  getCardType(_cardNumber: string): string {
    throw new Error('Not implemented');
  }
}
