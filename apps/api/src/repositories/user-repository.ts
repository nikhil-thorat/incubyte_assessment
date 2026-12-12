import { DatabaseError } from 'pg';

import type { Queryable } from '../storage/db.js';

export type UserRole = 'user' | 'admin';

export type User = {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
};

export type CreateUserInput = {
  email: string;
  passwordHash: string;
};

export class DuplicateEmailError extends Error {
  constructor() {
    super('A user with this email already exists.');
    this.name = 'DuplicateEmailError';
  }
}

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
};

const userColumns = 'id, email, password_hash, role, created_at';

export async function createUser(db: Queryable, input: CreateUserInput): Promise<User> {
  try {
    const result = await db.query<UserRow>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING ${userColumns}`,
      [input.email, input.passwordHash],
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error('User insert did not return a row.');
    }

    return toUser(row);
  } catch (error) {
    if (
      error instanceof DatabaseError &&
      error.code === '23505' &&
      error.constraint === 'users_email_key'
    ) {
      throw new DuplicateEmailError();
    }

    throw error;
  }
}

export async function findUserByEmail(db: Queryable, email: string): Promise<User | null> {
  const result = await db.query<UserRow>(`SELECT ${userColumns} FROM users WHERE email = $1`, [
    email,
  ]);

  const row = result.rows[0];
  return row ? toUser(row) : null;
}

export async function findUserById(db: Queryable, id: string): Promise<User | null> {
  const result = await db.query<UserRow>(`SELECT ${userColumns} FROM users WHERE id = $1`, [id]);

  const row = result.rows[0];
  return row ? toUser(row) : null;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}
