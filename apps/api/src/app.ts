import express, { type Express } from 'express';
import type { Logger } from 'pino';

import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';

interface CreateAppOptions {
  includeErrorDetails?: boolean;
  logger: Logger;
}

export function createApp({ includeErrorDetails = false, logger }: CreateAppOptions): Express {
  const app = express();
  app.use(express.json());
  app.use(notFoundHandler);
  app.use(errorHandler({ includeErrorDetails, logger }));
  return app;
}
