// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { SessionManager } from './session';
import { createApiClient, unwrap } from './http-client';
import { ApiError } from './errors';

const API = 'http://api.test';

function authBody(token: string, role = 'STUDENT') {
  return {
    accessToken: token,
    tokenType: 'Bearer',
    expiresIn: 900,
    sessionId: 's1',
    refreshTokenExpiresAt: '2030-01-01T00:00:00.000Z',
    user: {
      id: '1',
      role,
      accountStatus: 'ACTIVE',
      preferredLanguage: 'SI',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** A fake API: /auth/refresh answers with `refresh`; /auth/me needs the token "fresh". */
function fakeApi(refresh: () => Response) {
  const calls = { refresh: 0, me: [] as (string | null)[] };
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const path = new URL(request.url).pathname;
    if (path === '/api/v1/auth/refresh') {
      calls.refresh += 1;
      expect(request.headers.get('X-App')).toBe('student');
      expect(request.credentials).toBe('include');
      return Promise.resolve(refresh());
    }
    const auth = request.headers.get('Authorization');
    calls.me.push(auth);
    return Promise.resolve(
      auth === 'Bearer fresh'
        ? json(200, authBody('fresh').user)
        : json(401, { statusCode: 401, code: 'AUTH_TOKEN_INVALID', message: 'expired' }),
    );
  });
  return { calls, fetchMock: fetchMock as unknown as typeof fetch };
}

function setup(refresh: () => Response) {
  const { calls, fetchMock } = fakeApi(refresh);
  const session = new SessionManager({
    apiUrl: API,
    app: 'student',
    fetch: fetchMock,
    retryDelays: [0, 0],
  });
  const onSessionLost = vi.fn();
  const api = createApiClient({ apiUrl: API, session, onSessionLost, fetch: fetchMock });
  return { api, session, calls, onSessionLost };
}

describe('API client auth', () => {
  it('sends the access token and refreshes once for parallel 401s', async () => {
    const { api, session, calls } = setup(() => json(200, authBody('fresh')));
    session.setFromAuthResponse(authBody('expired') as never);

    const results = await Promise.all([
      api.GET('/api/v1/auth/me'),
      api.GET('/api/v1/auth/me'),
      api.GET('/api/v1/auth/me'),
    ]);

    expect(calls.refresh).toBe(1);
    expect(results.every((r) => r.response.status === 200)).toBe(true);
    expect(calls.me.filter((a) => a === 'Bearer expired')).toHaveLength(3);
    expect(calls.me.filter((a) => a === 'Bearer fresh')).toHaveLength(3);
    expect(session.accessToken).toBe('fresh');
  });

  it('reports a lost session when the refresh fails', async () => {
    const { api, session, onSessionLost } = setup(() =>
      json(401, { statusCode: 401, code: 'AUTH_REFRESH_TOKEN_INVALID', message: 'no' }),
    );
    session.setFromAuthResponse(authBody('expired') as never);

    const result = await api.GET('/api/v1/auth/me');

    expect(result.response.status).toBe(401);
    expect(onSessionLost).toHaveBeenCalledOnce();
    expect(session.accessToken).toBeNull();
    expect(() => unwrap(result)).toThrow(ApiError);
  });

  it('keeps the session when the refresh fails for a temporary reason (5xx)', async () => {
    const { api, session, calls, onSessionLost } = setup(() =>
      json(500, { statusCode: 500, code: 'INTERNAL_ERROR', message: 'busy' }),
    );
    session.setFromAuthResponse(authBody('expired') as never);

    const result = await api.GET('/api/v1/auth/me');

    expect(result.response.status).toBe(401);
    expect(calls.refresh).toBe(3);
    expect(onSessionLost).not.toHaveBeenCalled();
    expect(session.accessToken).toBe('expired');
  });

  it('retries a temporary refresh failure and then succeeds', async () => {
    const answers = [
      json(503, { statusCode: 503 }),
      json(429, { statusCode: 429 }),
      json(200, authBody('fresh')),
    ];
    const { api, session, calls, onSessionLost } = setup(() => answers.shift() ?? json(500, {}));
    session.setFromAuthResponse(authBody('expired') as never);

    const result = await api.GET('/api/v1/auth/me');

    expect(result.response.status).toBe(200);
    expect(calls.refresh).toBe(3);
    expect(onSessionLost).not.toHaveBeenCalled();
    expect(session.accessToken).toBe('fresh');
  });

  it('refuses a session of another role (tutor on the Student App)', async () => {
    const { session } = setup(() => json(200, authBody('fresh', 'TUTOR')));
    await expect(session.refresh()).resolves.toBe(false);
    expect(session.accessToken).toBeNull();
  });

  it('does not refresh-and-retry a failed login', async () => {
    const { api, calls } = setup(() => json(200, authBody('fresh')));
    const result = await api.POST('/api/v1/auth/student/login', {
      body: { identifier: '0771234567', password: 'wrong' },
    });
    expect(result.response.status).toBe(401);
    expect(calls.refresh).toBe(0);
  });
});

describe('ApiError', () => {
  it('exposes field errors from VALIDATION_FAILED', () => {
    const error = new ApiError(400, {
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: 'Invalid',
      details: [{ field: 'email', messages: ['Enter an email address.'] }],
    });
    expect(error.fieldErrors()).toEqual({ email: ['Enter an email address.'] });
  });
});

describe('session restore hint', () => {
  function memoryStorage() {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    };
  }

  it('skips the refresh call for a browser that never signed in', async () => {
    const { calls, fetchMock } = fakeApi(() => json(200, authBody('fresh')));
    const session = new SessionManager({
      apiUrl: API,
      app: 'student',
      fetch: fetchMock,
      hintStorage: memoryStorage(),
    });
    await expect(session.restore()).resolves.toBe(false);
    expect(calls.refresh).toBe(0);
  });

  it('remembers a sign-in, restores with it, and forgets it when the session ends', async () => {
    const storage = memoryStorage();
    const { calls, fetchMock } = fakeApi(() => json(200, authBody('fresh')));
    const first = new SessionManager({
      apiUrl: API,
      app: 'student',
      fetch: fetchMock,
      hintStorage: storage,
    });
    first.setFromAuthResponse(
      authBody('login') as Parameters<SessionManager['setFromAuthResponse']>[0],
    );
    expect(storage.data.get('elearner.session.student')).toBe('1');

    // A new page load: the hint says there may be a session, so restore asks the API.
    const second = new SessionManager({
      apiUrl: API,
      app: 'student',
      fetch: fetchMock,
      hintStorage: storage,
    });
    await expect(second.restore()).resolves.toBe(true);
    expect(calls.refresh).toBe(1);

    second.clear();
    expect(storage.data.has('elearner.session.student')).toBe(false);
  });

  it('drops the hint when the refresh cookie is no longer valid', async () => {
    const storage = memoryStorage();
    storage.setItem('elearner.session.student', '1');
    const { fetchMock } = fakeApi(() => json(401, { code: 'AUTH_REFRESH_TOKEN_INVALID' }));
    const session = new SessionManager({
      apiUrl: API,
      app: 'student',
      fetch: fetchMock,
      hintStorage: storage,
    });
    // A new page load with a stale hint: the failed restore forgets it.
    await expect(session.restore()).resolves.toBe(false);
    expect(storage.data.has('elearner.session.student')).toBe(false);
  });
});
