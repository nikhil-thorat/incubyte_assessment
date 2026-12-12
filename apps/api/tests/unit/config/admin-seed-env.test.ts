import { describe, expect, it } from 'vitest';

import { loadAdminSeedEnv } from '../../../src/config/admin-seed-env.js';

const validEnv: NodeJS.ProcessEnv = {
  DATABASE_URL: 'postgres://user:password@localhost:5432/incubyte',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'strong-password',
};

describe('loadAdminSeedEnv', () => {
  it('parses a valid admin seed configuration', () => {
    expect(loadAdminSeedEnv(validEnv)).toEqual(validEnv);
  });

  it('requires the admin email and password', () => {
    expect(() => loadAdminSeedEnv({ DATABASE_URL: validEnv.DATABASE_URL })).toThrow(/ADMIN_EMAIL/);
    expect(() =>
      loadAdminSeedEnv({ DATABASE_URL: validEnv.DATABASE_URL, ADMIN_EMAIL: validEnv.ADMIN_EMAIL }),
    ).toThrow(/ADMIN_PASSWORD/);
  });

  it('rejects invalid values', () => {
    expect(() => loadAdminSeedEnv({ ...validEnv, ADMIN_EMAIL: 'not-an-email' })).toThrow(
      /ADMIN_EMAIL/,
    );
    expect(() => loadAdminSeedEnv({ ...validEnv, ADMIN_PASSWORD: 'short' })).toThrow(
      /ADMIN_PASSWORD/,
    );
    expect(() =>
      loadAdminSeedEnv({ ...validEnv, DATABASE_URL: 'mysql://localhost/incubyte' }),
    ).toThrow(/PostgreSQL/);
  });

  it('does not leak the admin password in validation errors', () => {
    const password = 'secret-password';

    try {
      loadAdminSeedEnv({ ...validEnv, ADMIN_PASSWORD: password, ADMIN_EMAIL: 'invalid' });
      expect.fail('loadAdminSeedEnv should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).not.toContain(password);
    }
  });
});
