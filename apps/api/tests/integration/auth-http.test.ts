import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AUTH_COOKIE_NAME } from '../../src/http/cookies.js';
import { seedAdmin } from '../../src/services/admin-seed-service.js';
import { createPool } from '../../src/storage/db.js';
import { createTestApp } from '../helpers/app.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);
const app = createTestApp(pool);

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

beforeEach(async () => {
  await resetTables(pool);
});

afterAll(async () => {
  await pool.end();
});

function setCookies(response: {
  headers: Record<string, string | string[] | undefined>;
}): string[] {
  const header = response.headers['set-cookie'];

  if (Array.isArray(header)) {
    return header;
  }

  return header ? [header] : [];
}

function authCookie(response: { headers: Record<string, string | string[] | undefined> }): string {
  const cookie = setCookies(response).find((value) => value.startsWith(`${AUTH_COOKIE_NAME}=`));

  if (!cookie) {
    throw new Error('Expected an authentication cookie.');
  }

  return cookie;
}

function authCookiePair(response: {
  headers: Record<string, string | string[] | undefined>;
}): string {
  return authCookie(response).split(';')[0] ?? '';
}

describe('POST /api/auth/register', () => {
  it('creates a user with name and city, sets an HttpOnly cookie and returns the public user', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '  Aarav Sharma  ',
      email: '  User@Example.COM ',
      city: '  Bangalore  ',
      password: 'password123',
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        name: 'Aarav Sharma',
        email: 'user@example.com',
        city: 'Bangalore',
        role: 'user',
        createdAt: expect.any(String),
      },
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');

    const cookie = authCookie(response);
    expect(cookie.startsWith(`${AUTH_COOKIE_NAME}=`)).toBe(true);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Max-Age=3600');
    expect(cookie).not.toContain('Secure');

    const me = await request(app).get('/api/auth/me').set('Cookie', authCookiePair(response));

    expect(me.status).toBe(200);
    expect(me.body).toEqual(response.body);
  });

  it('rejects invalid data without creating a session', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'short',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(setCookies(response)).toHaveLength(0);
  });

  it('rejects missing name or city on registration', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'missing-profile@example.com',
      password: 'password123',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(setCookies(response)).toHaveLength(0);
  });

  it('does not allow public role assignment', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Admin Wannabe',
      email: 'admin@example.com',
      city: 'Bangalore',
      password: 'password123',
      role: 'admin',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(setCookies(response)).toHaveLength(0);
  });

  it('rejects duplicate emails regardless of case', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'duplicate@example.com',
      city: 'Bangalore',
      password: 'password123',
    });

    const response = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUPLICATE@example.com',
      city: 'Pune',
      password: 'password456',
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });
});

describe('POST /api/auth/login', () => {
  it('authenticates valid credentials and establishes a session', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@example.com',
      city: 'Hyderabad',
      password: 'password123',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: 'LOGIN@example.com',
      password: 'password123',
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      name: 'Login User',
      email: 'login@example.com',
      city: 'Hyderabad',
      role: 'user',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(authCookie(response)).toContain('HttpOnly');
  });

  it('rejects invalid credentials', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'password123',
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(setCookies(response)).toHaveLength(0);
  });

  it('rejects malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/auth/me', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an invalid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=not-a-valid-token`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects a token for a user that no longer exists', async () => {
    const register = await request(app).post('/api/auth/register').send({
      name: 'Deleted User',
      email: 'deleted@example.com',
      city: 'Chennai',
      password: 'password123',
    });

    await pool.query('DELETE FROM users WHERE id = $1', [register.body.user.id]);

    const response = await request(app).get('/api/auth/me').set('Cookie', authCookiePair(register));

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('returns the seeded admin role', async () => {
    await seedAdmin(pool, {
      email: 'admin@example.com',
      password: 'strong-password',
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'strong-password',
    });

    const response = await request(app).get('/api/auth/me').set('Cookie', authCookiePair(login));

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      email: 'admin@example.com',
      role: 'admin',
    });
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the authentication cookie', async () => {
    const response = await request(app).post('/api/auth/logout');

    expect(response.status).toBe(204);
    expect(response.text).toBe('');

    const cookie = authCookie(response);
    expect(cookie.startsWith(`${AUTH_COOKIE_NAME}=;`)).toBe(true);
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    expect(cookie).toContain('HttpOnly');
  });
});

describe('CORS', () => {
  it('allows preflight requests from configured origins', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-methods']).toContain('POST');
    expect(response.headers['access-control-allow-headers']).toContain('Content-Type');
  });

  it('rejects preflight requests from unknown origins', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'http://evil.example')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CORS_ORIGIN_DENIED');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('returns credentialed CORS headers on normal requests', async () => {
    const response = await request(app).get('/api/auth/me').set('Origin', 'http://localhost:3000');

    expect(response.status).toBe(401);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });
});
