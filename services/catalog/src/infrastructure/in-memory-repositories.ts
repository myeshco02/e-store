import {
  CategoryRepository,
  Clock,
  ProductRepository,
} from '../application/ports.js';
import { Category } from '../domain/category.js';
import { CategoryId, ProductId, SYSTEM_USER_ID } from '../domain/ids.js';
import type { Product } from '../domain/product.js';

export class InMemoryProductRepository extends ProductRepository {
  private readonly items = new Map<ProductId, Product>();
  private lastId = 0;

  async nextId(): Promise<ProductId> {
    return ProductId(++this.lastId);
  }

  async findById(id: ProductId): Promise<Product | null> {
    return this.items.get(id) ?? null;
  }

  async findAll(): Promise<Product[]> {
    return [...this.items.values()];
  }

  async save(product: Product): Promise<void> {
    this.items.set(product.id, product);
  }
}

const SEED_CATEGORIES = ['Electronics', 'Books', 'Home & Garden'];

export class InMemoryCategoryRepository extends CategoryRepository {
  private readonly items: Map<CategoryId, Category>;

  constructor(at = new Date()) {
    super();
    this.items = new Map(
      SEED_CATEGORIES.map((name, i) => {
        const category = Category.create(
          CategoryId(i + 1),
          name,
          SYSTEM_USER_ID,
          at,
        );
        return [category.id, category];
      }),
    );
  }

  async findById(id: CategoryId): Promise<Category | null> {
    return this.items.get(id) ?? null;
  }

  async findAll(): Promise<Category[]> {
    return [...this.items.values()];
  }
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
