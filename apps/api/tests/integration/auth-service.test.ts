import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { verifyPassword } from '../../src/auth/password.js';
import { verifyAuthToken } from '../../src/auth/token.js';
import { loginUser, registerUser } from '../../src/services/auth-service.js';
import { findUserByEmail } from '../../src/repositories/user-repository.js';
import { createPool } from '../../src/storage/db.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);
const config = {
  jwtSecret: 'test-secret-that-is-at-least-32-characters',
  jwtTtlSeconds: 3600,
};

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

beforeEach(async () => {
  await resetTables(pool);
});

afterAll(async () => {
  await pool.end();
});

describe('registerUser', () => {
  it('creates a user with name, city, a hashed password and returns a token', async () => {
    const result = await registerUser(
      pool,
      {
        name: 'Aarav Sharma',
        email: 'User@Example.com',
        city: 'Bangalore',
        password: 'password123',
      },
      config,
    );

    expect(Object.keys(result.user).sort()).toEqual([
      'city',
      'createdAt',
      'email',
      'id',
      'name',
      'role',
    ]);
    expect(result.user).toMatchObject({
      name: 'Aarav Sharma',
      email: 'user@example.com',
      city: 'Bangalore',
      role: 'user',
    });
    await expect(verifyAuthToken(result.token, config.jwtSecret)).resolves.toEqual({
      userId: result.user.id,
      role: 'user',
    });

    const stored = await findUserByEmail(pool, 'USER@example.com');

    if (!stored) {
      throw new Error('Expected the registered user to exist.');
    }

    expect(stored.passwordHash).not.toBe('password123');
    await expect(verifyPassword(stored.passwordHash, 'password123')).resolves.toBe(true);
  });

  it('rejects a duplicate email regardless of case', async () => {
    await registerUser(
      pool,
      {
        name: 'First',
        email: 'duplicate@example.com',
        city: 'Bangalore',
        password: 'password123',
      },
      config,
    );

    await expect(
      registerUser(
        pool,
        {
          name: 'Second',
          email: 'DUPLICATE@example.com',
          city: 'Pune',
          password: 'password456',
        },
        config,
      ),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'EMAIL_ALREADY_REGISTERED',
    });
  });
});

describe('loginUser', () => {
  it('returns the user and a token for valid credentials', async () => {
    const registered = await registerUser(
      pool,
      {
        name: 'Login User',
        email: 'login@example.com',
        city: 'Hyderabad',
        password: 'password123',
      },
      config,
    );

    const result = await loginUser(
      pool,
      { email: 'LOGIN@example.com', password: 'password123' },
      config,
    );

    expect(result.user).toEqual(registered.user);
    await expect(verifyAuthToken(result.token, config.jwtSecret)).resolves.toEqual({
      userId: registered.user.id,
      role: 'user',
    });
  });

  it('rejects an incorrect password', async () => {
    await registerUser(
      pool,
      {
        name: 'Login User',
        email: 'login@example.com',
        city: 'Hyderabad',
        password: 'password123',
      },
      config,
    );

    await expect(
      loginUser(pool, { email: 'login@example.com', password: 'wrong-password' }, config),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('rejects an unknown email with the same error', async () => {
    await expect(
      loginUser(pool, { email: 'missing@example.com', password: 'password123' }, config),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });
});
