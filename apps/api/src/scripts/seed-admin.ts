import { loadAdminSeedEnv } from '../config/admin-seed-env.js';
import { loadDotEnv } from '../config/load-env.js';
import { seedAdmin } from '../services/admin-seed-service.js';
import { createPool } from '../storage/db.js';

async function main(): Promise<void> {
  loadDotEnv();

  const env = loadAdminSeedEnv();
  const pool = createPool(env.DATABASE_URL);

  try {
    const result = await seedAdmin(pool, {
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });

    console.log(result.created ? 'Admin user created.' : 'Admin user already exists.');
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Admin seed failed.');
  process.exitCode = 1;
});
