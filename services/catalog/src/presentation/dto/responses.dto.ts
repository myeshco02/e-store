import type { BaseModel } from '../../domain/base-model.js';
import type { Category } from '../../domain/category.js';
import type { Product } from '../../domain/product.js';

abstract class BaseResponse {
  id: number;
  deleted: boolean;
  createdAt: string;
  /** UUID of the author. */
  createdBy: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export class CategoryResponse extends BaseResponse {
  name: string;
}

export class ProductResponse extends BaseResponse {
  name: string;
  ean: string;
  /** Decimal string with 2 decimal places, e.g. "129.99". */
  price: string;
  stock: number;
  sku: string;
  category: CategoryResponse;
}

function audit(model: BaseModel<number>): BaseResponse {
  return {
    id: model.id,
    deleted: model.deleted,
    createdAt: model.createdAt.toISOString(),
    createdBy: model.createdBy,
    updatedAt: model.updatedAt?.toISOString() ?? null,
    updatedBy: model.updatedBy,
  };
}

export function toCategoryResponse(category: Category): CategoryResponse {
  return { ...audit(category), name: category.name };
}

export function toProductResponse(product: Product): ProductResponse {
  return {
    ...audit(product),
    name: product.name,
    ean: product.ean,
    price: product.price.toDecimalString(),
    stock: product.stock,
    sku: product.sku,
    category: toCategoryResponse(product.category),
  };
}
