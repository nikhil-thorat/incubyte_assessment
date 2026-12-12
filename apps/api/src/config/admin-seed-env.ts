import { z } from 'zod';

const adminSeedEnvSchema = z.object({
  DATABASE_URL: z
    .url()
    .refine(
      (value) => value.startsWith('postgres://') || value.startsWith('postgresql://'),
      'must be a PostgreSQL connection URL',
    ),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(8, 'must be at least 8 characters'),
});

export type AdminSeedEnv = z.infer<typeof adminSeedEnvSchema>;

export function loadAdminSeedEnv(source: NodeJS.ProcessEnv = process.env): AdminSeedEnv {
  const result = adminSeedEnvSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');

    throw new Error(`Invalid admin seed configuration: ${issues}`);
  }

  return result.data;
}
