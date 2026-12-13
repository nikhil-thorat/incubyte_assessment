import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

import { GET, POST } from './route';

describe('API proxy route handler', () => {
  const originalInternalUrl = process.env.API_INTERNAL_URL;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalInternalUrl === undefined) {
      delete process.env.API_INTERNAL_URL;
    } else {
      process.env.API_INTERNAL_URL = originalInternalUrl;
    }
  });

  it('forwards path, query string, cookie header, and set-cookie responses', async () => {
    process.env.API_INTERNAL_URL = 'http://api.railway.internal:4000/';

    const upstreamHeaders = new Headers({
      'content-type': 'application/json',
      'x-request-id': 'req-123',
    });
    upstreamHeaders.append('set-cookie', 'auth_token=abc; Path=/; HttpOnly; Secure; SameSite=Lax');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ events: [] }), {
        status: 200,
        headers: upstreamHeaders,
      }),
    );

    const request = new NextRequest('https://web.example.com/api/events?city=Bangalore', {
      method: 'GET',
      headers: {
        cookie: 'auth_token=existing',
        'x-request-id': 'req-123',
      },
    });

    const response = await GET(request);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0]!;
    expect(calledUrl).toBe('http://api.railway.internal:4000/api/events?city=Bangalore');
    expect((calledInit?.headers as Headers).get('cookie')).toBe('auth_token=existing');

    expect(response.status).toBe(200);
    expect(response.headers.get('x-request-id')).toBe('req-123');
    expect(response.headers.getSetCookie()).toEqual([
      'auth_token=abc; Path=/; HttpOnly; Secure; SameSite=Lax',
    ]);
    await expect(response.json()).resolves.toEqual({ events: [] });
  });

  it('handles 204 responses without a body', async () => {
    process.env.API_INTERNAL_URL = 'http://api.railway.internal:4000';

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

    const request = new NextRequest('https://web.example.com/api/auth/logout', {
      method: 'POST',
    });

    const response = await POST(request);
    expect(response.status).toBe(204);
    expect(response.body).toBeNull();
  });

  it('returns 502 when upstream API is unreachable', async () => {
    process.env.API_INTERNAL_URL = 'http://api.railway.internal:4000';

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));

    const request = new NextRequest('https://web.example.com/api/health', {
      method: 'GET',
    });

    const response = await GET(request);
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'API service is temporarily unavailable.',
      },
    });
  });
});
