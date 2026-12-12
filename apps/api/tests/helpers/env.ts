import { z } from 'zod';

const schema = z.object({
  DATABASE_URL_TEST: z
    .url()
    .refine(
      (value) => value.startsWith('postgres://') || value.startsWith('postgresql://'),
      'must be a PostgreSQL connection URL',
    ),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  throw new Error('DATABASE_URL_TEST is required for database tests.');
}

const databaseName = new URL(parsed.data.DATABASE_URL_TEST).pathname;

if (!databaseName.includes('test')) {
  throw new Error('Refusing to run database tests against a non-test database.');
}

export const testDatabaseUrl = parsed.data.DATABASE_URL_TEST;
