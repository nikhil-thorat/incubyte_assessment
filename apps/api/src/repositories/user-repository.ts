import type { Queryable } from '../storage/db.js';
import { isForeignKeyViolation, isUniqueViolation } from '../storage/pg-errors.js';

export type UserRole = 'user' | 'admin';

export type User = {
  id: string;
  name: string;
  email: string;
  city: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
};

export type UserWithBookingCount = User & {
  bookingCount: number;
};

export type CreateUserInput = {
  name: string;
  email: string;
  city: string;
  passwordHash: string;
};

export type UpdateUserInput = {
  name: string;
  city: string;
  role: UserRole;
};

export class DuplicateEmailError extends Error {
  constructor() {
    super('A user with this email already exists.');
    this.name = 'DuplicateEmailError';
  }
}

export class UserHasBookingsError extends Error {
  constructor() {
    super('A user with existing bookings cannot be deleted.');
    this.name = 'UserHasBookingsError';
  }
}

type UserRow = {
  id: string;
  name: string;
  email: string;
  city: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
};

const userColumns = 'id, name, email, city, password_hash, role, created_at';

export async function createUser(db: Queryable, input: CreateUserInput): Promise<User> {
  return insertUser(db, input, 'user');
}

export async function createAdmin(db: Queryable, input: CreateUserInput): Promise<User> {
  return insertUser(db, input, 'admin');
}

async function insertUser(db: Queryable, input: CreateUserInput, role: UserRole): Promise<User> {
  try {
    const result = await db.query<UserRow>(
      `INSERT INTO users (name, email, city, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${userColumns}`,
      [input.name.trim(), normalizeEmail(input.email), input.city.trim(), input.passwordHash, role],
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error('User insert did not return a row.');
    }

    return toUser(row);
  } catch (error) {
    if (isUniqueViolation(error, 'users_email_key')) {
      throw new DuplicateEmailError();
    }

    throw error;
  }
}

export async function findUserByEmail(db: Queryable, email: string): Promise<User | null> {
  const result = await db.query<UserRow>(`SELECT ${userColumns} FROM users WHERE email = $1`, [
    normalizeEmail(email),
  ]);

  const row = result.rows[0];
  return row ? toUser(row) : null;
}

export async function findUserById(db: Queryable, id: string): Promise<User | null> {
  const result = await db.query<UserRow>(`SELECT ${userColumns} FROM users WHERE id = $1`, [id]);

  const row = result.rows[0];
  return row ? toUser(row) : null;
}

type UserWithBookingCountRow = UserRow & {
  booking_count: number;
};

export async function listUsers(db: Queryable): Promise<UserWithBookingCount[]> {
  const result = await db.query<UserWithBookingCountRow>(
    `SELECT u.id,
            u.name,
            u.email,
            u.city,
            u.password_hash,
            u.role,
            u.created_at,
            COUNT(b.id)::int AS booking_count
       FROM users u
       LEFT JOIN bookings b ON b.user_id = u.id
      GROUP BY u.id
      ORDER BY u.created_at DESC, u.id DESC`,
  );

  return result.rows.map((row) => ({
    ...toUser(row),
    bookingCount: row.booking_count,
  }));
}

export async function updateUser(
  db: Queryable,
  id: string,
  input: UpdateUserInput,
): Promise<User | null> {
  const result = await db.query<UserRow>(
    `UPDATE users
        SET name = $1,
            city = $2,
            role = $3
      WHERE id = $4
      RETURNING ${userColumns}`,
    [input.name.trim(), input.city.trim(), input.role, id],
  );

  const row = result.rows[0];
  return row ? toUser(row) : null;
}

export async function deleteUser(db: Queryable, id: string): Promise<boolean> {
  try {
    const result = await db.query('DELETE FROM users WHERE id = $1', [id]);
    return result.rowCount === 1;
  } catch (error) {
    if (isForeignKeyViolation(error, 'bookings_user_id_fkey')) {
      throw new UserHasBookingsError();
    }

    throw error;
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    city: row.city,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}
