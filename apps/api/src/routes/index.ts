import { Router } from 'express';
import type { Pool } from 'pg';

import type { AuthCookieConfig } from '../http/cookies.js';
import type { AuthConfig } from '../services/auth-service.js';
import { createAuthRouter } from './auth-routes.js';
import { createEventRouter } from './event-routes.js';
import { createBookingRouter } from './booking-routes.js';
import { createUserRouter } from './user-routes.js';

export type ApiRouterDependencies = {
  db: Pool;
  authConfig: AuthConfig;
  cookie: AuthCookieConfig;
};

export function createApiRouter(dependencies: ApiRouterDependencies): Router {
  const router = Router();

  router.get('/health', async (_request, response) => {
    try {
      await dependencies.db.query('SELECT 1');
      response.status(200).json({ status: 'ok' });
    } catch {
      response.status(503).json({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database unavailable.',
        },
      });
    }
  });

  router.use('/auth', createAuthRouter(dependencies));
  router.use('/events', createEventRouter(dependencies));
  router.use('/bookings', createBookingRouter(dependencies));
  router.use('/users', createUserRouter(dependencies));

  return router;
}
