import express, { type Express, type Router } from 'express';
import type { Logger } from 'pino';

import { cors } from './middleware/cors.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { requestId } from './middleware/request-id.js';
import { requestLogger } from './middleware/request-logger.js';

interface CreateAppOptions {
  allowedOrigins?: string[];
  apiRouter: Router;
  includeErrorDetails?: boolean;
  logger: Logger;
}

export function createApp({
  allowedOrigins = [],
  apiRouter,
  includeErrorDetails = false,
  logger,
}: CreateAppOptions): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestId);
  app.use(requestLogger(logger));
  app.use(cors({ allowedOrigins }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler({ includeErrorDetails, logger }));
  return app;
}
