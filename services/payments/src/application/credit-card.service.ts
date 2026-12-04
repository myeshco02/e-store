// Port of the course's C# helpers. Equivalents: string.IsNullOrWhiteSpace -> isNullOrWhiteSpace,
// char.IsDigit (any Unicode decimal digit, \p{Nd}) -> isDigit, cardNumber[i] - '0' -> charCodeAt.
const isNullOrWhiteSpace = (value: string | null | undefined) =>
  value == null || value.trim() === '';
const isDigit = (char: string) => /^\p{Nd}$/u.test(char);

export class CreditCardService {
  validateCard(cardNumber: string): boolean {
    if (isNullOrWhiteSpace(cardNumber)) return false;

    cardNumber = cardNumber.replaceAll(' ', '').replaceAll('-', '');
    if (![...cardNumber].every(isDigit)) return false;

    let sum = 0;
    let alternate = false;

    for (let i = cardNumber.length - 1; i >= 0; i--) {
      let digit = cardNumber.charCodeAt(i) - '0'.charCodeAt(0);

      if (alternate) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }

      sum += digit;
      alternate = !alternate;
    }

    return sum % 10 === 0;
  }
}
