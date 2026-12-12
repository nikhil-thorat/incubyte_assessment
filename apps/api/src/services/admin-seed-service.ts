import { hashPassword } from '../auth/password.js';
import { ConflictError } from '../errors/app-error.js';
import {
  DuplicateEmailError,
  createAdmin,
  findUserByEmail,
  type User,
} from '../repositories/user-repository.js';
import type { Queryable } from '../storage/db.js';
import { toPublicUser, type PublicUser } from './auth-service.js';

export type SeedAdminInput = {
  email: string;
  password: string;
  name?: string;
  city?: string;
};

export type SeedAdminResult = {
  user: PublicUser;
  created: boolean;
};

export async function seedAdmin(db: Queryable, input: SeedAdminInput): Promise<SeedAdminResult> {
  const existing = await findUserByEmail(db, input.email);

  if (existing) {
    return existingAdminResult(existing);
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const user = await createAdmin(db, {
      name: input.name?.trim() || 'Admin',
      email: input.email,
      city: input.city?.trim() || 'Bangalore',
      passwordHash,
    });
    return { user: toPublicUser(user), created: true };
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      const raced = await findUserByEmail(db, input.email);

      if (raced) {
        return existingAdminResult(raced);
      }
    }

    throw error;
  }
}

function existingAdminResult(user: User): SeedAdminResult {
  if (user.role !== 'admin') {
    throw new ConflictError(
      'ADMIN_EMAIL_IN_USE',
      'A non-admin account already uses the configured admin email.',
    );
  }

  return { user: toPublicUser(user), created: false };
}
