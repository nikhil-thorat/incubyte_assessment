import { Router } from 'express';

import type { AuthCookieConfig } from '../http/cookies.js';
import type { AuthConfig } from '../services/auth-service.js';
import type { Queryable } from '../storage/db.js';
import { createAuthRouter } from './auth-routes.js';
import { createEventRouter } from './event-routes.js';

export type ApiRouterDependencies = {
  db: Queryable;
  authConfig: AuthConfig;
  cookie: AuthCookieConfig;
};

export function createApiRouter(dependencies: ApiRouterDependencies): Router {
  const router = Router();

  router.use('/auth', createAuthRouter(dependencies));
  router.use('/events', createEventRouter(dependencies));

  return router;
}
