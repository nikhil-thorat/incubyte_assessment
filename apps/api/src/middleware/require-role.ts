import type { RequestHandler } from 'express';

import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import type { UserRole } from '../repositories/user-repository.js';

export function requireRole(role: UserRole): RequestHandler {
  return (request, _response, next) => {
    if (!request.user) {
      next(new UnauthorizedError());
      return;
    }

    if (request.user.role !== role) {
      next(new ForbiddenError());
      return;
    }

    next();
  };
}

export const requireAdmin = requireRole('admin');
