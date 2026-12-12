import type { RequestHandler } from 'express';

import { verifyAuthToken, type AuthTokenPayload } from '../auth/token.js';
import { UnauthorizedError } from '../errors/app-error.js';
import { readCookie, type AuthCookieConfig } from '../http/cookies.js';
import { findUserById } from '../repositories/user-repository.js';
import { toPublicUser } from '../services/auth-service.js';
import type { Queryable } from '../storage/db.js';

export type AuthenticateOptions = {
  db: Queryable;
  cookie: AuthCookieConfig;
  jwtSecret: string;
};

export function authenticate({ db, cookie, jwtSecret }: AuthenticateOptions): RequestHandler {
  return async (request, _response, next) => {
    try {
      const token = readCookie(request.headers.cookie, cookie.name);

      if (!token) {
        throw new UnauthorizedError();
      }

      let payload: AuthTokenPayload;

      try {
        payload = await verifyAuthToken(token, jwtSecret);
      } catch {
        throw new UnauthorizedError('INVALID_TOKEN', 'Invalid or expired session.');
      }

      const user = await findUserById(db, payload.userId);

      if (!user) {
        throw new UnauthorizedError('INVALID_TOKEN', 'Invalid or expired session.');
      }

      request.user = toPublicUser(user);
      next();
    } catch (error) {
      next(error);
    }
  };
}
