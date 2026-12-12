import pino from 'pino';
import type { Pool } from 'pg';

import { createApp } from '../../src/app.js';
import { AUTH_COOKIE_NAME, type AuthCookieConfig } from '../../src/http/cookies.js';
import { createApiRouter } from '../../src/routes/index.js';
import type { AuthConfig } from '../../src/services/auth-service.js';

export const testAuthConfig: AuthConfig = {
  jwtSecret: 'test-secret-that-is-at-least-32-characters',
  jwtTtlSeconds: 3600,
};

export const testCookieConfig: AuthCookieConfig = {
  name: AUTH_COOKIE_NAME,
  secure: false,
  sameSite: 'lax',
  maxAgeMs: 3_600_000,
};

type TestAppOverrides = {
  allowedOrigins?: string[];
  authConfig?: AuthConfig;
  cookie?: AuthCookieConfig;
};

export function createTestApp(pool: Pool, overrides: TestAppOverrides = {}) {
  return createApp({
    allowedOrigins: overrides.allowedOrigins ?? ['http://localhost:3000'],
    apiRouter: createApiRouter({
      db: pool,
      authConfig: overrides.authConfig ?? testAuthConfig,
      cookie: overrides.cookie ?? testCookieConfig,
    }),
    logger: pino({ level: 'silent' }),
  });
}
