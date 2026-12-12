import { randomUUID } from 'node:crypto';

import type { RequestHandler } from 'express';

const REQUEST_ID_HEADER = 'x-request-id';
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export const requestId: RequestHandler = (request, response, next) => {
  const incoming = request.header(REQUEST_ID_HEADER);
  const id = incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();

  request.requestId = id;
  response.setHeader('X-Request-Id', id);
  next();
};
