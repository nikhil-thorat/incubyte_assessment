import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createPool } from '../../src/storage/db.js';
import { withTransaction } from '../../src/storage/transaction.js';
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

describe('withTransaction', () => {
  it('commits work when the callback succeeds', async () => {
    await withTransaction(pool, async (client) => {
      await client.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [
        'commit@example.com',
        'hashed-password',
      ]);
    });

    const result = await pool.query('SELECT id FROM users WHERE email = $1', [
      'commit@example.com',
    ]);

    expect(result.rowCount).toBe(1);
  });

  it('rolls back work when the callback throws', async () => {
    await expect(
      withTransaction(pool, async (client) => {
        await client.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [
          'rollback@example.com',
          'hashed-password',
        ]);
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    const result = await pool.query('SELECT id FROM users WHERE email = $1', [
      'rollback@example.com',
    ]);

    expect(result.rowCount).toBe(0);
  });
});
