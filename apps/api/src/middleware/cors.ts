import type { RequestHandler } from 'express';

const ALLOWED_METHODS = 'GET,POST,PUT,PATCH,DELETE,OPTIONS';
const ALLOWED_HEADERS = 'Content-Type,X-Request-Id';

export function cors({ allowedOrigins }: { allowedOrigins: string[] }): RequestHandler {
  return (request, response, next) => {
    const origin = request.headers.origin;
    const isAllowed = typeof origin === 'string' && allowedOrigins.includes(origin);

    response.vary('Origin');

    if (isAllowed) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Allow-Credentials', 'true');
      response.setHeader('Access-Control-Expose-Headers', 'X-Request-Id');
    }

    if (request.method === 'OPTIONS') {
      if (!isAllowed) {
        response.status(403).json({
          error: { code: 'CORS_ORIGIN_DENIED', message: 'Origin not allowed.' },
        });
        return;
      }

      response.setHeader('Access-Control-Allow-Methods', ALLOWED_METHODS);
      response.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS);
      response.setHeader('Access-Control-Max-Age', '600');
      response.status(204).end();
      return;
    }

    next();
  };
}
