import { SignJWT, jwtVerify } from 'jose';

import type { UserRole } from '../repositories/user-repository.js';

export type AuthTokenPayload = {
  userId: string;
  role: UserRole;
};

export async function signAuthToken(
  payload: AuthTokenPayload,
  options: { secret: string; ttlSeconds: number },
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.userId)
    .setIssuedAt(now)
    .setExpirationTime(now + options.ttlSeconds)
    .sign(secretKey(options.secret));
}

export async function verifyAuthToken(token: string, secret: string): Promise<AuthTokenPayload> {
  const { payload } = await jwtVerify(token, secretKey(secret), {
    algorithms: ['HS256'],
  });

  if (typeof payload.sub !== 'string' || (payload.role !== 'user' && payload.role !== 'admin')) {
    throw new Error('Invalid authentication token payload.');
  }

  return { userId: payload.sub, role: payload.role };
}

function secretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}
