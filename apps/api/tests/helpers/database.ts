import { fileURLToPath } from 'node:url';

import { runner } from 'node-pg-migrate';
import type { Pool } from 'pg';

const migrationsDirectory = fileURLToPath(new URL('../../migrations', import.meta.url));

export async function migrate(
  databaseUrl: string,
  direction: 'up' | 'down',
  count?: number,
): Promise<void> {
  await runner({
    databaseUrl,
    dir: migrationsDirectory,
    direction,
    migrationsTable: 'pgmigrations',
    ...(count === undefined ? {} : { count }),
  });
}

export async function resetTables(pool: Pool): Promise<void> {
  await pool.query('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
}
