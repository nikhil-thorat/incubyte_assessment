import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { verifyPassword } from '../../src/auth/password.js';
import { createUser, findUserByEmail } from '../../src/repositories/user-repository.js';
import { seedAdmin } from '../../src/services/admin-seed-service.js';
import { createPool } from '../../src/storage/db.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

beforeEach(async () => {
  await resetTables(pool);
});

afterAll(async () => {
  await pool.end();
});

describe('seedAdmin', () => {
  it('creates an admin with a normalized email and hashed password', async () => {
    const result = await seedAdmin(pool, {
      email: '  Admin@Example.COM ',
      password: 'strong-password',
    });

    expect(result.created).toBe(true);
    expect(result.user).toMatchObject({
      name: 'Admin',
      email: 'admin@example.com',
      city: 'Bangalore',
      role: 'admin',
    });
    expect(Object.keys(result.user).sort()).toEqual([
      'city',
      'createdAt',
      'email',
      'id',
      'name',
      'role',
    ]);

    const stored = await findUserByEmail(pool, 'ADMIN@example.com');

    if (!stored) {
      throw new Error('Expected the seeded admin to exist.');
    }

    expect(stored.passwordHash).not.toBe('strong-password');
    await expect(verifyPassword(stored.passwordHash, 'strong-password')).resolves.toBe(true);
  });

  it('is idempotent for an existing admin', async () => {
    const first = await seedAdmin(pool, {
      email: 'admin@example.com',
      password: 'strong-password',
    });
    const second = await seedAdmin(pool, {
      email: 'ADMIN@example.com',
      password: 'different-password',
    });

    expect(second.created).toBe(false);
    expect(second.user.id).toBe(first.user.id);

    const stored = await findUserByEmail(pool, 'admin@example.com');
    expect(stored?.role).toBe('admin');
    await expect(verifyPassword(stored?.passwordHash ?? '', 'strong-password')).resolves.toBe(true);
  });

  it('refuses to promote an existing non-admin account', async () => {
    const existing = await createUser(pool, {
      name: 'Regular User',
      email: 'admin@example.com',
      city: 'Bangalore',
      passwordHash: 'user-hash',
    });

    await expect(
      seedAdmin(pool, { email: 'admin@example.com', password: 'strong-password' }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'ADMIN_EMAIL_IN_USE',
    });

    const stored = await findUserByEmail(pool, 'admin@example.com');
    expect(stored).toMatchObject({
      id: existing.id,
      role: 'user',
      passwordHash: 'user-hash',
    });
  });
});
