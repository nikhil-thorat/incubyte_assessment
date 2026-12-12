import { Router } from 'express';
import pino from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../../src/app.js';

const logger = pino({ level: 'silent' });
const apiRouter = Router();

describe('request id middleware', () => {
  it('propagates a valid incoming request id', async () => {
    const response = await request(createApp({ apiRouter, logger }))
      .get('/missing')
      .set('X-Request-Id', 'request-123');

    expect(response.headers['x-request-id']).toBe('request-123');
  });

  it('generates a request id when none is supplied', async () => {
    const response = await request(createApp({ apiRouter, logger })).get('/missing');

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('replaces an invalid request id', async () => {
    const response = await request(createApp({ apiRouter, logger }))
      .get('/missing')
      .set('X-Request-Id', 'not a valid id');

    expect(response.headers['x-request-id']).not.toBe('not a valid id');
    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
