import type { RequestHandler } from 'express';
import type { Pool } from 'pg';

import { UnauthorizedError } from '../errors/app-error.js';
import { parseWith } from '../http/validation.js';
import { deleteUser, listUsers, updateUser } from '../services/user-service.js';
import { updateUserSchema, userIdParamsSchema } from '../validators/user-validators.js';

export type UserController = {
  list: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
};

export function createUserController(db: Pool): UserController {
  return {
    list: async (_request, response) => {
      const users = await listUsers(db);
      response.status(200).json({ users });
    },

    update: async (request, response) => {
      if (!request.user) throw new UnauthorizedError();

      const { id } = parseWith(userIdParamsSchema, request.params);
      const input = parseWith(updateUserSchema, request.body);
      const user = await updateUser(db, request.user.id, id, input);
      response.status(200).json({ user });
    },

    remove: async (request, response) => {
      if (!request.user) throw new UnauthorizedError();

      const { id } = parseWith(userIdParamsSchema, request.params);
      await deleteUser(db, request.user.id, id);
      response.status(204).end();
    },
  };
}
