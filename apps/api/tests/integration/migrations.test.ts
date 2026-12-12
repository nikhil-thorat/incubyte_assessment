import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPool } from '../../src/storage/db.js';
import { migrate } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);

async function listTables(): Promise<string[]> {
  const result = await pool.query<{ table_name: string }>(
    `SELECT table_name
       FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('users', 'events', 'bookings')
      ORDER BY table_name`,
  );

  return result.rows.map((row) => row.table_name);
}

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

afterAll(async () => {
  await migrate(testDatabaseUrl, 'up');
  await pool.end();
});

describe('initial schema migration', () => {
  it('creates the users, events and bookings tables with user name/city and event city columns', async () => {
    await expect(listTables()).resolves.toEqual(['bookings', 'events', 'users']);

    const columns = await pool.query<{ table_name: string; column_name: string }>(
      `SELECT table_name, column_name
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND ((table_name = 'users' AND column_name IN ('name', 'city'))
            OR (table_name = 'events' AND column_name = 'city'))
        ORDER BY table_name, column_name`,
    );

    expect(columns.rows).toEqual([
      { table_name: 'events', column_name: 'city' },
      { table_name: 'users', column_name: 'city' },
      { table_name: 'users', column_name: 'name' },
    ]);
  });

  it('rolls back the schema and applies it again', async () => {
    await migrate(testDatabaseUrl, 'down', Infinity);
    await expect(listTables()).resolves.toEqual([]);

    await migrate(testDatabaseUrl, 'up');
    await expect(listTables()).resolves.toEqual(['bookings', 'events', 'users']);
  });
});
