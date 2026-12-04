import type { UserId } from './ids.js';

export interface AuditInfo {
  deleted: boolean;
  createdAt: Date;
  createdBy: UserId;
  updatedAt: Date | null;
  updatedBy: UserId | null;
}

export abstract class BaseModel<TId> {
  #deleted: boolean;
  #updatedAt: Date | null;
  #updatedBy: UserId | null;
  readonly createdAt: Date;
  readonly createdBy: UserId;

  protected constructor(
    readonly id: TId,
    audit: AuditInfo,
  ) {
    this.#deleted = audit.deleted;
    this.createdAt = audit.createdAt;
    this.createdBy = audit.createdBy;
    this.#updatedAt = audit.updatedAt;
    this.#updatedBy = audit.updatedBy;
  }

  protected static newAudit(by: UserId, at: Date): AuditInfo {
    return {
      deleted: false,
      createdAt: at,
      createdBy: by,
      updatedAt: null,
      updatedBy: null,
    };
  }

  get deleted(): boolean {
    return this.#deleted;
  }

  get updatedAt(): Date | null {
    return this.#updatedAt;
  }

  get updatedBy(): UserId | null {
    return this.#updatedBy;
  }

  markDeleted(by: UserId, at: Date): void {
    if (this.#deleted) return;
    this.#deleted = true;
    this.touch(by, at);
  }

  protected touch(by: UserId, at: Date): void {
    this.#updatedAt = at;
    this.#updatedBy = by;
  }
}
