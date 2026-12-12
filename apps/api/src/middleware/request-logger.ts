import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

export function requestLogger(logger: Logger): RequestHandler {
  return (request, response, next) => {
    const startedAt = process.hrtime.bigint();

    response.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const routePath = typeof request.route?.path === 'string' ? request.route.path : null;
      const route = routePath ? `${request.baseUrl}${routePath}` : 'unmatched';

      logger.info(
        {
          requestId: request.requestId,
          method: request.method,
          route,
          status: response.statusCode,
          durationMs: Math.round(durationMs * 1000) / 1000,
        },
        'request completed',
      );
    });

    next();
  };
}
