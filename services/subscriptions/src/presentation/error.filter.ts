import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { ResourceNotFoundError } from '../application/errors.js';
import { DomainException } from '../domain/exceptions/domain-exception.js';

@Catch(ResourceNotFoundError, DomainException)
export class ErrorFilter implements ExceptionFilter {
  catch(
    error: ResourceNotFoundError | DomainException,
    host: ArgumentsHost,
  ): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof ResourceNotFoundError) {
      response
        .status(404)
        .json({ statusCode: 404, error: 'not_found', message: error.message });
    } else {
      response
        .status(422)
        .json({ statusCode: 422, error: error.code, message: error.message });
    }
  }
}
