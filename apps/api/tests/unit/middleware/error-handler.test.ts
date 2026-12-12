import express, { type RequestHandler } from 'express';
import pino from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { ConflictError } from '../../../src/errors/app-error.js';
import { errorHandler } from '../../../src/middleware/error-handler.js';
import { notFoundHandler } from '../../../src/middleware/not-found.js';

const logger = pino({ level: 'silent' });

function appWith(handler: RequestHandler, includeErrorDetails = false) {
  const app = express();
  app.get('/test', handler);
  app.use(notFoundHandler);
  app.use(errorHandler({ includeErrorDetails, logger }));
  return app;
}

describe('error handling', () => {
  it('maps application errors to their status and error shape', async () => {
    const app = appWith(() => {
      throw new ConflictError('INSUFFICIENT_SEATS', 'Not enough seats are available.');
    });

    const response = await request(app).get('/test');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'INSUFFICIENT_SEATS',
        message: 'Not enough seats are available.',
      },
    });
  });

  it('hides unexpected error details by default', async () => {
    const app = appWith(() => {
      throw new Error('connection string leaked');
    });

    const response = await request(app).get('/test');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
    });
    expect(response.text).not.toContain('connection string leaked');
  });

  it('includes unexpected error details when explicitly enabled', async () => {
    const app = appWith(() => {
      throw new Error('helpful development detail');
    }, true);

    const response = await request(app).get('/test');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'helpful development detail' },
    });
  });

  it('returns a consistent JSON body for unknown routes', async () => {
    const app = appWith(() => undefined);

    const response = await request(app).get('/missing');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Resource not found.' },
    });
  });
});
