/**
 * The error body every API error uses (ErrorResponseDto). `details` is
 * typed loosely on purpose: validation errors send a list of field errors.
 */
export interface ErrorBody {
  statusCode?: number;
  code?: string;
  message?: string;
  details?: unknown;
  requestId?: string;
}

/**
 * An error answer from the API. Every API error uses ErrorResponseDto, whose
 * `code` (e.g. AUTH_INVALID_CREDENTIALS) is what the UI translates.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly requestId: string | null;

  constructor(status: number, body: ErrorBody | undefined) {
    super(body?.message ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.code ?? 'UNKNOWN_ERROR';
    this.details = body?.details;
    this.requestId = body?.requestId ?? null;
  }

  /** Field errors from a 400 VALIDATION_FAILED answer, keyed by field name. */
  fieldErrors(): Record<string, string[]> {
    if (!Array.isArray(this.details)) return {};
    const result: Record<string, string[]> = {};
    for (const item of this.details as unknown[]) {
      if (typeof item !== 'object' || item === null) continue;
      const { field, messages } = item as { field?: unknown; messages?: unknown };
      if (typeof field === 'string' && Array.isArray(messages)) {
        result[field] = messages.filter((m): m is string => typeof m === 'string');
      }
    }
    return result;
  }
}

/** The request never got an answer (offline, DNS, CORS, server down). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Network request failed', { cause });
    this.name = 'NetworkError';
  }
}

export function isApiError(error: unknown, code?: string): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}
