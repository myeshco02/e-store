import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export class ProductRequest {
  /** @example "Wireless mouse" */
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  /**
   * EAN-8 or EAN-13 barcode.
   * @example "5901234123457"
   */
  @Matches(/^(\d{8}|\d{13})$/, { message: 'ean must have 8 or 13 digits' })
  ean: string;

  /**
   * Unit price in PLN, at most 8 integer digits and 2 decimal places (decimal 10,2).
   * @example "129.99"
   */
  @Matches(/^\d{1,8}(\.\d{1,2})?$/, {
    message:
      'price must be a decimal with up to 2 decimal places, e.g. "129.99"',
  })
  price: string;

  /**
   * Units in stock. Defaults to 0 on create; kept unchanged on update when omitted.
   * @example 25
   */
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;

  /**
   * Stock Keeping Unit: 6–16 letters, digits or dashes.
   * @example "MOUSE-WL-01"
   */
  @Matches(/^[A-Za-z0-9-]{6,16}$/, {
    message: 'sku must have 6-16 letters, digits or dashes',
  })
  sku: string;

  /**
   * Id of an existing category (see GET /api/categories).
   * @example 1
   */
  @IsInt()
  @Min(1)
  categoryId: number;
}
