import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { requestId } from '../../../src/middleware/request-id.js';
import { requestLogger } from '../../../src/middleware/request-logger.js';
import { createCapturingLogger } from '../../helpers/logger.js';

describe('request logger', () => {
  it('logs method, route template, status, duration and request id', async () => {
    const { entries, logger } = createCapturingLogger();
    const app = express();
    app.use(requestId);
    app.use(requestLogger(logger));
    app.get('/events/:id', (_request, response) => {
      response.json({ ok: true });
    });

    const response = await request(app)
      .get('/events/123?secret=do-not-log')
      .set('X-Request-Id', 'req-1');

    expect(response.status).toBe(200);

    const entry = entries.find((item) => item.msg === 'request completed');
    expect(entry).toMatchObject({
      method: 'GET',
      route: '/events/:id',
      status: 200,
      requestId: 'req-1',
    });
    expect(typeof entry?.durationMs).toBe('number');
    expect(JSON.stringify(entry)).not.toContain('do-not-log');
  });

  it('labels requests that do not match a route', async () => {
    const { entries, logger } = createCapturingLogger();
    const app = express();
    app.use(requestId);
    app.use(requestLogger(logger));

    await request(app).get('/missing').set('X-Request-Id', 'req-2');

    const entry = entries.find((item) => item.msg === 'request completed');
    expect(entry).toMatchObject({
      route: 'unmatched',
      status: 404,
      requestId: 'req-2',
    });
  });
});
