import type { Category } from '../domain/category.js';
import { CategoryId, type ProductId, type UserId } from '../domain/ids.js';
import { Money } from '../domain/money.js';
import { Product } from '../domain/product.js';
import { ResourceNotFoundError } from './errors.js';
import type { CategoryRepository, Clock, ProductRepository } from './ports.js';

export interface ProductInput {
  name: string;
  ean: string;
  price: string;
  stock?: number;
  sku: string;
  categoryId: number;
}

export class ProductCatalogService {
  constructor(
    private readonly products: ProductRepository,
    private readonly categories: CategoryRepository,
    private readonly clock: Clock,
  ) {}

  async list(): Promise<Product[]> {
    return (await this.products.findAll()).filter((p) => !p.deleted);
  }

  async get(id: ProductId): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product || product.deleted)
      throw new ResourceNotFoundError('Product', id);
    return product;
  }

  async create(input: ProductInput, by: UserId): Promise<Product> {
    const details = await this.details(input);
    const product = Product.create(
      await this.products.nextId(),
      details,
      by,
      this.clock.now(),
    );
    await this.products.save(product);
    return product;
  }

  /** Full replacement of editable fields (PUT); stock is kept when omitted. */
  async update(
    id: ProductId,
    input: ProductInput,
    by: UserId,
  ): Promise<Product> {
    const product = await this.get(id);
    const details = await this.details(input);
    product.update(
      { ...details, stock: details.stock ?? product.stock },
      by,
      this.clock.now(),
    );
    await this.products.save(product);
    return product;
  }

  async delete(id: ProductId, by: UserId): Promise<void> {
    const product = await this.get(id);
    product.markDeleted(by, this.clock.now());
    await this.products.save(product);
  }

  async listCategories(): Promise<Category[]> {
    return (await this.categories.findAll()).filter((c) => !c.deleted);
  }

  private async details(input: ProductInput) {
    return {
      name: input.name,
      ean: input.ean,
      price: Money.fromDecimalString(input.price),
      stock: input.stock,
      sku: input.sku,
      category: await this.category(input.categoryId),
    };
  }

  private async category(id: number): Promise<Category> {
    const category = await this.categories.findById(CategoryId(id));
    if (!category || category.deleted)
      throw new ResourceNotFoundError('Category', id);
    return category;
  }
}
