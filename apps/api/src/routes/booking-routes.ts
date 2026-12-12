import { Router } from 'express';
import type { Pool } from 'pg';

import { createBookingController } from '../controllers/booking-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import type { AuthCookieConfig } from '../http/cookies.js';
import type { AuthConfig } from '../services/auth-service.js';

type BookingRouterDependencies = {
  db: Pool;
  authConfig: AuthConfig;
  cookie: AuthCookieConfig;
};

export function createBookingRouter(dependencies: BookingRouterDependencies): Router {
  const router = Router();
  const controller = createBookingController(dependencies.db);
  const auth = authenticate({
    db: dependencies.db,
    cookie: dependencies.cookie,
    jwtSecret: dependencies.authConfig.jwtSecret,
  });

  router.use(auth);
  router.get('/me', controller.listMine);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
