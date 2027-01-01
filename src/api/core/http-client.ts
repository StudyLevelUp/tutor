import { authUrl } from './auth-url';
import createClient, { type Client } from 'openapi-fetch';
import type { SessionManager } from './session';
import { ApiError, NetworkError, type ErrorBody } from './errors';
import type { paths } from './generated/schema';

export type ApiClient = Client<paths>;

/**
 * Auth endpoints that must never trigger a refresh-and-retry: they either
 * create the session themselves or a 401 from them is the real answer.
 */
const NO_REFRESH_PATHS = [
  '/auth/student/login',
  '/auth/student/register',
  '/auth/tutor/login',
  '/auth/tutor/accept-invite',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

function skipsRefresh(url: string): boolean {
  const { pathname } = new URL(url);
  return NO_REFRESH_PATHS.some((path) => pathname.endsWith(path));
}

/** A request whose address is the right one for auth calls (see authUrl). */
class ApiRequest extends Request {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input instanceof Request ? input : authUrl(String(input)), init);
  }
}

/**
 * Typed API client for one app. Every request:
 * - carries `Authorization: Bearer <access token>` when signed in;
 * - on 401, refreshes the session once (shared by parallel requests) and
 *   retries; if the API rejects the refresh, calls `onSessionLost` so the
 *   app can send the user to the login page (a temporary failure keeps the
 *   session).
 */
export function createApiClient(options: {
  apiUrl: string;
  session: SessionManager;
  onSessionLost?: () => void;
  fetch?: typeof fetch;
}): ApiClient {
  const { session } = options;
  const baseFetch = options.fetch ?? globalThis.fetch.bind(globalThis);

  const send = async (request: Request): Promise<Response> => {
    const token = session.accessToken;
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    try {
      return await baseFetch(request);
    } catch (error) {
      throw new NetworkError(error);
    }
  };

  const authFetch = async (input: Request): Promise<Response> => {
    const retry = input.clone();
    const hadToken = session.accessToken !== null;
    const response = await send(input);
    if (response.status !== 401 || skipsRefresh(input.url)) return response;

    // 401: the access token expired (or there was none yet). One refresh, one retry.
    const refreshed = await session.refresh();
    if (!refreshed) {
      // Only when the API rejected the refresh token. After a temporary
      // failure the session is kept and the request simply fails this time.
      if (hadToken && session.getSnapshot().accessToken === null) options.onSessionLost?.();
      return response;
    }
    return send(retry);
  };

  return createClient<paths>({
    baseUrl: options.apiUrl,
    Request: ApiRequest,
    credentials: 'include',
    fetch: authFetch,
  });
}

/**
 * Unwraps an openapi-fetch result: returns `data`, or throws ApiError.
 *
 *   const course = unwrap(await api.GET('/api/v1/public/courses/{courseRef}', {...}));
 */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.response.ok && result.error === undefined) return result.data as T;
  throw new ApiError(result.response.status, asErrorBody(result.error));
}

/** The error body when the server sent a JSON object (a proxy may send HTML or nothing). */
function asErrorBody(value: unknown): ErrorBody | undefined {
  return typeof value === 'object' && value !== null ? value : undefined;
}
