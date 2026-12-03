import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';
import { ErrorResponseDto } from '../dto/error-response.dto.js';

interface MappedError {
  status: number;
  message: string;
  details?: unknown;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { status, message, details } = this.map(exception);

    if (status >= 500) {
      this.logger.error(
        { err: exception, path: request.url, method: request.method },
        'Unhandled exception',
      );
    }

    const body: ErrorResponseDto = {
      statusCode: status,
      error: HttpStatus[status] ?? 'Error',
      message,
      ...(details !== undefined && { details }),
      path: request.url,
      timestamp: new Date().toISOString(),
    };
    response.status(status).json(body);
  }

  private map(exception: unknown): MappedError {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.fromPrismaError(exception);
    }
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    };
  }

  private fromHttpException(exception: HttpException): MappedError {
    const status = exception.getStatus();
    const res = exception.getResponse();
    if (typeof res === 'string') return { status, message: res };

    const { message, details } = res as {
      message?: string | string[];
      details?: unknown;
    };
    return {
      status,
      message: Array.isArray(message)
        ? message.join('; ')
        : (message ?? exception.message),
      details,
    };
  }

  private fromPrismaError(
    error: Prisma.PrismaClientKnownRequestError,
  ): MappedError {
    switch (error.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          message: 'Resource already exists',
          details: { fields: error.meta?.target },
        };
      case 'P2003':
        return {
          status: HttpStatus.CONFLICT,
          message: 'Related resource constraint failed',
        };
      case 'P2025':
        return { status: HttpStatus.NOT_FOUND, message: 'Resource not found' };
      default:
        this.logger.error(
          { code: error.code, meta: error.meta },
          'Unmapped Prisma error',
        );
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error',
        };
    }
  }
}
