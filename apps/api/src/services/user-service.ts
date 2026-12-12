import { ConflictError, NotFoundError } from '../errors/app-error.js';
import * as userRepository from '../repositories/user-repository.js';
import type { UpdateUserInput } from '../repositories/user-repository.js';
import type { Queryable } from '../storage/db.js';
import { toPublicUser, type PublicUser } from './auth-service.js';

export type AdminUser = PublicUser & {
  bookingCount: number;
};

export async function listUsers(db: Queryable): Promise<AdminUser[]> {
  const rows = await userRepository.listUsers(db);
  return rows.map((row) => ({
    ...toPublicUser(row),
    bookingCount: row.bookingCount,
  }));
}

export async function updateUser(
  db: Queryable,
  actorUserId: string,
  targetUserId: string,
  input: UpdateUserInput,
): Promise<PublicUser> {
  if (actorUserId === targetUserId && input.role !== 'admin') {
    throw new ConflictError('CANNOT_DEMOTE_SELF', 'You cannot remove your own admin role.');
  }

  const updated = await userRepository.updateUser(db, targetUserId, input);

  if (!updated) {
    throw new NotFoundError('User not found.');
  }

  return toPublicUser(updated);
}

export async function deleteUser(
  db: Queryable,
  actorUserId: string,
  targetUserId: string,
): Promise<void> {
  if (actorUserId === targetUserId) {
    throw new ConflictError('CANNOT_DELETE_SELF', 'You cannot delete your own account.');
  }

  let deleted: boolean;

  try {
    deleted = await userRepository.deleteUser(db, targetUserId);
  } catch (error) {
    if (error instanceof userRepository.UserHasBookingsError) {
      throw new ConflictError(
        'USER_HAS_BOOKINGS',
        'This user has bookings and cannot be deleted.',
      );
    }

    throw error;
  }

  if (!deleted) {
    throw new NotFoundError('User not found.');
  }
}
