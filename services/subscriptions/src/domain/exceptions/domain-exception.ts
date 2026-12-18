/** Broken business rule; codes are snake_case without a context prefix. */
export abstract class DomainException extends Error {
  protected constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
