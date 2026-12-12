import { Router } from 'express';

import {
  createAuthController,
  type AuthControllerDependencies,
} from '../controllers/auth-controller.js';
import { authenticate } from '../middleware/authenticate.js';

export function createAuthRouter(dependencies: AuthControllerDependencies): Router {
  const router = Router();
  const controller = createAuthController(dependencies);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/logout', controller.logout);
  router.get(
    '/me',
    authenticate({
      db: dependencies.db,
      cookie: dependencies.cookie,
      jwtSecret: dependencies.authConfig.jwtSecret,
    }),
    controller.me,
  );

  return router;
}
