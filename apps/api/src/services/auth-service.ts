import { hashPassword, verifyPassword } from '../auth/password.js';
import { signAuthToken } from '../auth/token.js';
import { ConflictError, UnauthorizedError } from '../errors/app-error.js';
import {
  DuplicateEmailError,
  createUser,
  findUserByEmail,
  type User,
  type UserRole,
} from '../repositories/user-repository.js';
import type { Queryable } from '../storage/db.js';

export type AuthConfig = {
  jwtSecret: string;
  jwtTtlSeconds: number;
};

export type RegisterCredentials = {
  name: string;
  email: string;
  city: string;
  password: string;
};

export type AuthCredentials = {
  email: string;
  password: string;
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  city: string;
  role: UserRole;
  createdAt: Date;
};

export type AuthResult = {
  user: PublicUser;
  token: string;
};

export async function registerUser(
  db: Queryable,
  credentials: RegisterCredentials,
  config: AuthConfig,
): Promise<AuthResult> {
  const passwordHash = await hashPassword(credentials.password);

  let user: User;

  try {
    user = await createUser(db, {
      name: credentials.name,
      email: credentials.email,
      city: credentials.city,
      passwordHash,
    });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      throw new ConflictError(
        'EMAIL_ALREADY_REGISTERED',
        'An account with this email already exists.',
      );
    }

    throw error;
  }

  const token = await signAuthToken(
    { userId: user.id, role: user.role },
    { secret: config.jwtSecret, ttlSeconds: config.jwtTtlSeconds },
  );

  return { user: toPublicUser(user), token };
}

export async function loginUser(
  db: Queryable,
  credentials: AuthCredentials,
  config: AuthConfig,
): Promise<AuthResult> {
  const user = await findUserByEmail(db, credentials.email);

  if (!user || !(await verifyPassword(user.passwordHash, credentials.password))) {
    throw new UnauthorizedError('INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const token = await signAuthToken(
    { userId: user.id, role: user.role },
    { secret: config.jwtSecret, ttlSeconds: config.jwtTtlSeconds },
  );

  return { user: toPublicUser(user), token };
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    city: user.city,
    role: user.role,
    createdAt: user.createdAt,
  };
}
