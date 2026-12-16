/**
 * The HTTP core shared by every API area: the typed client, the session,
 * errors and the React provider. Feature code imports the area folders
 * (e.g. `@/api/courses`); only cross-cutting code needs this one.
 */
export { ApiProvider } from './api-provider';
export { useApi, useAuth, type AuthStatus } from './api-context';
export { APP_ROLE, SessionManager, type AppKind, type SessionSnapshot } from './session';
export { createApiClient, unwrap, type ApiClient } from './http-client';
export { ApiError, NetworkError, isApiError, type ErrorBody } from './errors';
export { fileUpload, formUpload } from './multipart';
export {
  isNumericId,
  notRetried,
  toId,
  type JsonBody,
  type JsonResponse,
  type MultipartFields,
  type QueryParams,
} from './request';
export type * from './common.dto';
