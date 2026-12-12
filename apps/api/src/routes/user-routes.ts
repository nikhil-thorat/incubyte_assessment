import { Router } from 'express';
import type { Pool } from 'pg';

import { createUserController } from '../controllers/user-controller.js';
import type { AuthCookieConfig } from '../http/cookies.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/require-role.js';
import type { AuthConfig } from '../services/auth-service.js';

type UserRouterDependencies = {
  db: Pool;
  authConfig: AuthConfig;
  cookie: AuthCookieConfig;
};

export function createUserRouter(dependencies: UserRouterDependencies): Router {
  const router = Router();
  const controller = createUserController(dependencies.db);
  const auth = authenticate({
    db: dependencies.db,
    cookie: dependencies.cookie,
    jwtSecret: dependencies.authConfig.jwtSecret,
  });

  router.use(auth, requireAdmin);
  router.get('/', controller.list);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}
