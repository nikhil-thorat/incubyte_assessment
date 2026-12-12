import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  DuplicateEmailError,
  createAdmin,
  createUser,
  findUserByEmail,
  findUserById,
} from '../../src/repositories/user-repository.js';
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

describe('createUser', () => {
  it('inserts a user with name, city and the default role', async () => {
    const user = await createUser(pool, {
      name: '  Aarav Sharma  ',
      email: 'user@example.com',
      city: '  Bangalore  ',
      passwordHash: 'argon2-hash',
    });

    expect(user).toMatchObject({
      name: 'Aarav Sharma',
      email: 'user@example.com',
      city: 'Bangalore',
      passwordHash: 'argon2-hash',
      role: 'user',
    });
    expect(user.id).toEqual(expect.any(String));
    expect(user.createdAt).toBeInstanceOf(Date);
  });

  it('rejects a duplicate email', async () => {
    await createUser(pool, {
      name: 'First User',
      email: 'duplicate@example.com',
      city: 'Bangalore',
      passwordHash: 'first-hash',
    });

    await expect(
      createUser(pool, {
        name: 'Second User',
        email: 'duplicate@example.com',
        city: 'Pune',
        passwordHash: 'second-hash',
      }),
    ).rejects.toBeInstanceOf(DuplicateEmailError);
  });

  it('normalizes email addresses before storing and looking up', async () => {
    const user = await createUser(pool, {
      name: 'Mixed User',
      email: '  Mixed@Example.COM  ',
      city: 'Hyderabad',
      passwordHash: 'argon2-hash',
    });

    expect(user.email).toBe('mixed@example.com');
    await expect(findUserByEmail(pool, 'MIXED@EXAMPLE.COM')).resolves.toEqual(user);
  });

  it('treats email addresses case-insensitively for duplicates', async () => {
    await createUser(pool, {
      name: 'Case User',
      email: 'Case@Example.com',
      city: 'Chennai',
      passwordHash: 'first-hash',
    });

    await expect(
      createUser(pool, {
        name: 'Case User Two',
        email: 'case@example.COM',
        city: 'Mumbai',
        passwordHash: 'second-hash',
      }),
    ).rejects.toBeInstanceOf(DuplicateEmailError);
  });

  it('leaves the original user unchanged when a duplicate is rejected', async () => {
    const original = await createUser(pool, {
      name: 'Original User',
      email: 'unchanged@example.com',
      city: 'Bangalore',
      passwordHash: 'first-hash',
    });

    await expect(
      createUser(pool, {
        name: 'Duplicate User',
        email: 'unchanged@example.com',
        city: 'Pune',
        passwordHash: 'second-hash',
      }),
    ).rejects.toBeInstanceOf(DuplicateEmailError);

    await expect(findUserByEmail(pool, 'unchanged@example.com')).resolves.toMatchObject({
      id: original.id,
      passwordHash: 'first-hash',
    });
  });
});

describe('createAdmin', () => {
  it('inserts a user with the admin role', async () => {
    const user = await createAdmin(pool, {
      name: 'Event Admin',
      email: '  Admin@Example.COM ',
      city: 'Bangalore',
      passwordHash: 'argon2-hash',
    });

    expect(user).toMatchObject({
      name: 'Event Admin',
      email: 'admin@example.com',
      city: 'Bangalore',
      passwordHash: 'argon2-hash',
      role: 'admin',
    });
  });
});

describe('findUserByEmail', () => {
  it('returns the matching user', async () => {
    const created = await createUser(pool, {
      name: 'Find Email',
      email: 'find-by-email@example.com',
      city: 'Mumbai',
      passwordHash: 'argon2-hash',
    });

    await expect(findUserByEmail(pool, 'find-by-email@example.com')).resolves.toEqual(created);
  });

  it('returns null when no user matches', async () => {
    await expect(findUserByEmail(pool, 'missing@example.com')).resolves.toBeNull();
  });
});

describe('findUserById', () => {
  it('returns the matching user', async () => {
    const created = await createUser(pool, {
      name: 'Find Id',
      email: 'find-by-id@example.com',
      city: 'Pune',
      passwordHash: 'argon2-hash',
    });

    await expect(findUserById(pool, created.id)).resolves.toEqual(created);
  });

  it('returns null when no user matches', async () => {
    await expect(findUserById(pool, '00000000-0000-0000-0000-000000000000')).resolves.toBeNull();
  });
});
