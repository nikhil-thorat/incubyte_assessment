import { afterAll, describe, expect, it } from 'vitest';

import { createPool } from '../../src/storage/db.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);

afterAll(async () => {
  await pool.end();
});

describe('database connection', () => {
  it('connects to PostgreSQL', async () => {
    const result = await pool.query<{ value: number }>('SELECT 1 AS value');

    expect(result.rows[0]?.value).toBe(1);
  });
});
