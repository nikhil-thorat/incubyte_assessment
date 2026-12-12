import { Router } from 'express';
import type { Pool } from 'pg';

import { createEventController } from '../controllers/event-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/require-role.js';
import type { AuthCookieConfig } from '../http/cookies.js';
import type { AuthConfig } from '../services/auth-service.js';

type EventRouterDependencies = {
  db: Pool;
  authConfig: AuthConfig;
  cookie: AuthCookieConfig;
};

export function createEventRouter(dependencies: EventRouterDependencies): Router {
  const router = Router();
  const controller = createEventController(dependencies.db);
  const auth = authenticate({
    db: dependencies.db,
    cookie: dependencies.cookie,
    jwtSecret: dependencies.authConfig.jwtSecret,
  });

  router.use(auth);
  router.get('/search', controller.search);
  router.get('/', controller.list);
  router.get('/:id', controller.get);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);
  router.post('/:id/book', controller.book);

  return router;
}
