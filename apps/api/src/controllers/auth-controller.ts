import type { RequestHandler } from 'express';

import { UnauthorizedError } from '../errors/app-error.js';
import { clearAuthCookie, setAuthCookie, type AuthCookieConfig } from '../http/cookies.js';
import { parseWith } from '../http/validation.js';
import { loginUser, registerUser, type AuthConfig } from '../services/auth-service.js';
import type { Queryable } from '../storage/db.js';
import { loginSchema, registerSchema } from '../validators/auth-validators.js';

export type AuthControllerDependencies = {
  db: Queryable;
  authConfig: AuthConfig;
  cookie: AuthCookieConfig;
};

export type AuthController = {
  register: RequestHandler;
  login: RequestHandler;
  logout: RequestHandler;
  me: RequestHandler;
};

export function createAuthController({
  db,
  authConfig,
  cookie,
}: AuthControllerDependencies): AuthController {
  return {
    register: async (request, response) => {
      const input = parseWith(registerSchema, request.body);
      const result = await registerUser(db, input, authConfig);

      setAuthCookie(response, result.token, cookie);
      response.status(201).json({ user: result.user });
    },

    login: async (request, response) => {
      const input = parseWith(loginSchema, request.body);
      const result = await loginUser(db, input, authConfig);

      setAuthCookie(response, result.token, cookie);
      response.status(200).json({ user: result.user });
    },

    logout: (_request, response) => {
      clearAuthCookie(response, cookie);
      response.status(204).end();
    },

    me: (request, response) => {
      if (!request.user) {
        throw new UnauthorizedError();
      }

      response.status(200).json({ user: request.user });
    },
  };
}
