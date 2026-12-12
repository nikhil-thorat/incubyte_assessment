import type { CookieOptions, Response } from 'express';

export const AUTH_COOKIE_NAME = 'auth_token';

export type AuthCookieConfig = {
  name: string;
  secure: boolean;
  sameSite: CookieOptions['sameSite'];
  maxAgeMs: number;
};

export function setAuthCookie(response: Response, token: string, config: AuthCookieConfig): void {
  response.cookie(config.name, token, {
    httpOnly: true,
    secure: config.secure,
    sameSite: config.sameSite,
    maxAge: config.maxAgeMs,
    path: '/',
  });
}

export function clearAuthCookie(response: Response, config: AuthCookieConfig): void {
  response.clearCookie(config.name, {
    httpOnly: true,
    secure: config.secure,
    sameSite: config.sameSite,
    path: '/',
  });
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) {
    return undefined;
  }

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');

    if (separator === -1) {
      continue;
    }

    const key = part.slice(0, separator).trim();

    if (key !== name) {
      continue;
    }

    const value = part.slice(separator + 1).trim();

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return undefined;
}
