import { describe, expect, it } from 'vitest';

import { loadEnv } from '../../../src/config/env.js';

const validEnv: NodeJS.ProcessEnv = {
  DATABASE_URL: 'postgres://user:password@localhost:5432/incubyte',
  JWT_SECRET: 'a'.repeat(32),
};

describe('loadEnv', () => {
  it('parses values and applies defaults', () => {
    const env = loadEnv(validEnv);

    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      LOG_LEVEL: 'info',
      DATABASE_URL: validEnv.DATABASE_URL,
      JWT_SECRET: validEnv.JWT_SECRET,
      JWT_TTL_SECONDS: 7200,
      CORS_ORIGINS: '',
    });
  });

  it('parses explicit numeric values', () => {
    const env = loadEnv({ ...validEnv, PORT: '5000', JWT_TTL_SECONDS: '60' });

    expect(env.PORT).toBe(5000);
    expect(env.JWT_TTL_SECONDS).toBe(60);
  });

  it('requires a database URL and a JWT secret', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ DATABASE_URL: validEnv.DATABASE_URL })).toThrow(/JWT_SECRET/);
    expect(() => loadEnv({ JWT_SECRET: validEnv.JWT_SECRET })).toThrow(/DATABASE_URL/);
  });

  it('rejects a short JWT secret', () => {
    expect(() => loadEnv({ ...validEnv, JWT_SECRET: 'too-short' })).toThrow(/JWT_SECRET/);
  });

  it('rejects a non-PostgreSQL database URL', () => {
    expect(() => loadEnv({ ...validEnv, DATABASE_URL: 'mysql://localhost/incubyte' })).toThrow(
      /PostgreSQL/,
    );
  });

  it('rejects an invalid port', () => {
    expect(() => loadEnv({ ...validEnv, PORT: 'not-a-number' })).toThrow(/PORT/);
  });

  it('does not leak secret values in validation errors', () => {
    const jwtSecret = 'secret-that-must-not-appear-in-errors';

    try {
      loadEnv({ ...validEnv, JWT_SECRET: jwtSecret, PORT: 'invalid' });
      expect.fail('loadEnv should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).not.toContain(jwtSecret);
    }
  });
});
