import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';

import { signAuthToken, verifyAuthToken } from '../../src/auth/token.js';

const secret = 'test-secret-that-is-at-least-32-characters';

function secretKey(): Uint8Array {
  return new TextEncoder().encode(secret);
}

describe('auth tokens', () => {
  it('signs and verifies a token', async () => {
    const token = await signAuthToken(
      { userId: 'user-1', role: 'admin' },
      { secret, ttlSeconds: 60 },
    );

    await expect(verifyAuthToken(token, secret)).resolves.toEqual({
      userId: 'user-1',
      role: 'admin',
    });
  });

  it('rejects a token signed with another secret', async () => {
    const token = await signAuthToken(
      { userId: 'user-1', role: 'user' },
      { secret, ttlSeconds: 60 },
    );

    await expect(
      verifyAuthToken(token, 'another-secret-that-is-at-least-32-chars'),
    ).rejects.toThrow();
  });

  it('rejects an expired token', async () => {
    const token = await signAuthToken(
      { userId: 'user-1', role: 'user' },
      { secret, ttlSeconds: -1 },
    );

    await expect(verifyAuthToken(token, secret)).rejects.toThrow();
  });

  it('rejects a token with an invalid role', async () => {
    const token = await new SignJWT({ role: 'superuser' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('user-1')
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1000) + 60)
      .sign(secretKey());

    await expect(verifyAuthToken(token, secret)).rejects.toThrow(
      'Invalid authentication token payload.',
    );
  });

  it('rejects a token without a subject', async () => {
    const token = await new SignJWT({ role: 'user' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1000) + 60)
      .sign(secretKey());

    await expect(verifyAuthToken(token, secret)).rejects.toThrow(
      'Invalid authentication token payload.',
    );
  });
});
