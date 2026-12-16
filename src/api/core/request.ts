import { ApiError } from './errors';
import type { paths } from './generated/schema';

/** IDs are strings in every DTO but integers in the API's paths. */
export function toId(id: string | number): number {
  return Number(id);
}

/** True for an ID that can be sent to the API (route params may be anything). */
export function isNumericId(id: string | null | undefined): id is string {
  return typeof id === 'string' && /^\d+$/.test(id);
}

/** Query retry rule for lookups by ID: a 4xx answer (e.g. 404) is final, network trouble is retried. */
export function notRetried(failureCount: number, error: Error): boolean {
  return !(error instanceof ApiError) && failureCount < 2;
}

type Method = 'get' | 'put' | 'post' | 'patch' | 'delete';

/** The query-string parameters of an endpoint, e.g. QueryParams<'/api/v1/tutor/courses/{courseId}/reviews', 'get'>. */
export type QueryParams<P extends keyof paths, M extends Method> = paths[P][M] extends {
  parameters: { query?: infer Q };
}
  ? NonNullable<Q>
  : never;

/** The JSON body of an endpoint's success answer. */
export type JsonResponse<
  P extends keyof paths,
  M extends Method,
  Status extends number = 200,
> = paths[P][M] extends {
  responses: Record<Status, { content: { 'application/json': infer R } }>;
}
  ? R
  : never;

/** The JSON request body of an endpoint. */
export type JsonBody<P extends keyof paths, M extends Method> = paths[P][M] extends {
  requestBody?: { content: { 'application/json': infer B } };
}
  ? B
  : never;

/** The form fields of a multipart endpoint, without the file (sent separately). */
export type MultipartFields<P extends keyof paths, M extends Method> = paths[P][M] extends {
  requestBody?: { content: { 'multipart/form-data': infer B } };
}
  ? Omit<B, 'file'>
  : never;
