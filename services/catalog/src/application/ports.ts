import type { Category } from '../domain/category.js';
import type { CategoryId, ProductId } from '../domain/ids.js';
import type { Product } from '../domain/product.js';

// Abstract classes, not interfaces: they double as DI tokens at runtime.

export abstract class ProductRepository {
  abstract nextId(): Promise<ProductId>;
  abstract findById(id: ProductId): Promise<Product | null>;
  abstract findAll(): Promise<Product[]>;
  abstract save(product: Product): Promise<void>;
}

export abstract class CategoryRepository {
  abstract findById(id: CategoryId): Promise<Category | null>;
  abstract findAll(): Promise<Category[]>;
}

export abstract class Clock {
  abstract now(): Date;
}
