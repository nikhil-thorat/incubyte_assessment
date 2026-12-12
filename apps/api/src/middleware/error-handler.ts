import type { ErrorRequestHandler } from 'express';
import type { Logger } from 'pino';

import { AppError } from '../errors/app-error.js';

interface ErrorHandlerOptions {
  includeErrorDetails: boolean;
  logger: Logger;
}

export function errorHandler({
  includeErrorDetails,
  logger,
}: ErrorHandlerOptions): ErrorRequestHandler {
  return (error, request, response, _next) => {
    if (error instanceof AppError) {
      response.status(error.statusCode).json({
        error: { code: error.code, message: error.message },
      });
      return;
    }

    logger.error({ err: error, requestId: request.requestId }, 'Unhandled error');

    const message =
      includeErrorDetails && error instanceof Error
        ? error.message
        : 'An unexpected error occurred.';

    response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message },
    });
  };
}
