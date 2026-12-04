import { type AuditInfo, BaseModel } from './base-model.js';
import type { Category } from './category.js';
import type { ProductId, UserId } from './ids.js';
import type { Money } from './money.js';

export interface ProductDetails {
  name: string;
  ean: string;
  price: Money;
  stock: number;
  sku: string;
  category: Category;
}

export class Product extends BaseModel<ProductId> {
  #details: ProductDetails;

  private constructor(
    id: ProductId,
    details: ProductDetails,
    audit: AuditInfo,
  ) {
    super(id, audit);
    this.#details = { ...details };
  }

  static create(
    id: ProductId,
    details: Omit<ProductDetails, 'stock'> & { stock?: number },
    by: UserId,
    at: Date,
  ): Product {
    return new Product(
      id,
      { ...details, stock: details.stock ?? 0 },
      BaseModel.newAudit(by, at),
    );
  }

  get name(): string {
    return this.#details.name;
  }
  get ean(): string {
    return this.#details.ean;
  }
  get price(): Money {
    return this.#details.price;
  }
  get stock(): number {
    return this.#details.stock;
  }
  get sku(): string {
    return this.#details.sku;
  }
  get category(): Category {
    return this.#details.category;
  }

  update(details: ProductDetails, by: UserId, at: Date): void {
    this.#details = { ...details };
    this.touch(by, at);
  }
}
