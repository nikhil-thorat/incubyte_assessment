import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { loadDotEnv } from './config/load-env.js';
import { AUTH_COOKIE_NAME } from './http/cookies.js';
import { createLogger } from './logging/logger.js';
import { createApiRouter } from './routes/index.js';
import { createPool } from './storage/db.js';

loadDotEnv();

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const pool = createPool(env.DATABASE_URL);
const app = createApp({
  allowedOrigins: env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  apiRouter: createApiRouter({
    db: pool,
    authConfig: {
      jwtSecret: env.JWT_SECRET,
      jwtTtlSeconds: env.JWT_TTL_SECONDS,
    },
    cookie: {
      name: AUTH_COOKIE_NAME,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAgeMs: env.JWT_TTL_SECONDS * 1000,
    },
  }),
  includeErrorDetails: env.NODE_ENV !== 'production',
  logger,
});

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'API listening');
});

let shuttingDown = false;

function shutdown(signal: string): void {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');

  const forceTimer = setTimeout(() => {
    logger.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000);

  forceTimer.unref();

  server.close((error) => {
    clearTimeout(forceTimer);

    if (error) {
      logger.error({ err: error }, 'Error closing HTTP server.');
    }

    pool
      .end()
      .then(() => {
        process.exit(error ? 1 : 0);
      })
      .catch((poolError: unknown) => {
        logger.error({ err: poolError }, 'Error closing database pool.');
        process.exit(1);
      });
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
