export class ResourceNotFoundError extends Error {
  constructor(
    readonly resource: string,
    readonly id: number | string,
  ) {
    super(`${resource} ${id} not found`);
    this.name = 'ResourceNotFoundError';
  }
}
