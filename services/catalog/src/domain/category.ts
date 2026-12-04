import { type AuditInfo, BaseModel } from './base-model.js';
import type { CategoryId, UserId } from './ids.js';

export class Category extends BaseModel<CategoryId> {
  readonly #name: string;

  private constructor(id: CategoryId, name: string, audit: AuditInfo) {
    super(id, audit);
    this.#name = name;
  }

  static create(id: CategoryId, name: string, by: UserId, at: Date): Category {
    return new Category(id, name, BaseModel.newAudit(by, at));
  }

  get name(): string {
    return this.#name;
  }
}
