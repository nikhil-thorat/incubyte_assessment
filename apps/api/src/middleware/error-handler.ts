import type { ErrorRequestHandler } from 'express';
import type { Logger } from 'pino';

import { AppError } from '../errors/app-error.js';

interface ErrorHandlerOptions {
  includeErrorDetails: boolean;
  logger: Logger;
}

interface RequestBodyError extends Error {
  type?: string;
}

function isRequestBodyError(error: unknown): error is RequestBodyError {
  return error instanceof Error && 'type' in error;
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

    if (isRequestBodyError(error)) {
      if (error.type === 'entity.parse.failed') {
        response.status(400).json({
          error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
        });
        return;
      }

      if (error.type === 'entity.too.large') {
        response.status(413).json({
          error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' },
        });
        return;
      }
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
