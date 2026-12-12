import { fileURLToPath } from 'node:url';

import { runner } from 'node-pg-migrate';

import { loadEnv } from '../config/env.js';
import { loadDotEnv } from '../config/load-env.js';

const migrationsDirectory = fileURLToPath(new URL('../../migrations', import.meta.url));

async function main(): Promise<void> {
  const [directionArg, countArg] = process.argv.slice(2);

  if (directionArg !== 'up' && directionArg !== 'down') {
    throw new Error('Usage: tsx src/scripts/migrate.ts <up|down> [count]');
  }

  const count = countArg === undefined ? undefined : Number(countArg);

  if (count !== undefined && (!Number.isInteger(count) || count < 1)) {
    throw new Error('count must be a positive integer');
  }

  loadDotEnv();
  const env = loadEnv();

  await runner({
    databaseUrl: env.DATABASE_URL,
    dir: migrationsDirectory,
    direction: directionArg,
    migrationsTable: 'pgmigrations',
    ...(count === undefined ? {} : { count }),
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
