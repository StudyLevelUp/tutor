import type en from './messages/en.json';

/** API error codes that have a translated message (errors.codes.* in the message files). */
export type TranslatedErrorCode = keyof (typeof en)['errors']['codes'];

/** The message key for an API error code, or null when it has no translation yet. */
export function errorCodeKey(
  code: string | undefined | null,
): `codes.${TranslatedErrorCode}` | null {
  if (!code) return null;
  return isTranslatedCode(code) ? `codes.${code}` : null;
}

const TRANSLATED_CODES = new Set<string>([
  'QUIZ_NOT_PUBLISHABLE',
  'QUIZ_HAS_ATTEMPTS',
  'QUIZ_QUESTION_LOCKED',
  'CHAPTER_TIME_TAKEN',
  'VIDEO_QUESTION_TIME_TAKEN',
  'PAST_PAPER_QUESTION_EXISTS',
  'CHAPTER_ALREADY_LINKED',
  'CONFLICT',
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'PERMISSION_DENIED',
  'NOT_FOUND',
  'RESOURCE_NOT_FOUND',
  'RATE_LIMITED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_TOKEN_INVALID',
  'AUTH_REFRESH_TOKEN_MISSING',
  'AUTH_REFRESH_TOKEN_INVALID',
  'AUTH_REFRESH_TOKEN_REUSED',
  'AUTH_ACCOUNT_LOCKED',
  'AUTH_ACCOUNT_SUSPENDED',
  'AUTH_WEAK_PASSWORD',
  'AUTH_PASSWORD_REUSED',
  'AUTH_CURRENT_PASSWORD_INCORRECT',
  'AUTH_RESET_TOKEN_INVALID',
  'AUTH_RESET_CODE_INVALID',
  'AUTH_INVITE_INVALID',
  'ACCOUNT_ALREADY_EXISTS',
  'WRONG_APP',
  'ENROLMENT_ALREADY_EXISTS',
  'COURSE_NOT_ENROLLABLE',
  'INVALID_ID',
  'ENROLMENT_REQUIRED',
  'VIDEO_NOT_READY',
  'REPORT_TARGET_INVALID',
  'QUIZ_ATTEMPT_ALREADY_SUBMITTED',
  'QUIZ_ATTEMPT_EXPIRED',
  'QUIZ_ATTEMPT_NOT_SUBMITTED',
  'QUIZ_EMPTY',
  'REVIEW_ALREADY_EXISTS',
  'REVIEW_NOT_ALLOWED',
  'ACCOUNT_DELETE_NOT_ALLOWED',
  'TUTOR_NOT_APPROVED',
  'COURSE_LOCKED_FOR_REVIEW',
  'COURSE_STRUCTURE_LOCKED',
  'COURSE_INVALID_STATUS_TRANSITION',
  'COURSE_NOT_READY',
  'COURSE_DELETE_NOT_ALLOWED',
  'CONTENT_HAS_STUDENT_ACTIVITY',
  'UPLOAD_SESSION_CLOSED',
  'VIDEO_IN_USE',
  'UPLOAD_INVALID',
] satisfies TranslatedErrorCode[]);

function isTranslatedCode(code: string): code is TranslatedErrorCode {
  return TRANSLATED_CODES.has(code);
}
