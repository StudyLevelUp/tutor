/**
 * Client-side checks before an upload, matching the API's limits
 * (UPLOAD_MAX_*_MB and UPLOAD_ALLOWED_*_TYPES in the API config).
 */
const MB = 1024 * 1024;

export const FILE_RULES = {
  image: {
    types: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 5 * MB,
    accept: '.jpg,.jpeg,.png,.webp',
  },
  pdf: { types: ['application/pdf'], maxBytes: 25 * MB, accept: '.pdf,application/pdf' },
  /** A qualification's supporting document: a PDF or a photo of the certificate. */
  certificate: {
    types: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 25 * MB,
    accept: '.pdf,.jpg,.jpeg,.png,.webp',
  },
  video: {
    types: ['video/mp4', 'video/quicktime', 'video/x-matroska', 'video/webm'],
    maxBytes: 4096 * MB,
    accept: '.mp4,.mov,.mkv,.webm,video/mp4,video/quicktime,video/x-matroska,video/webm',
  },
  /** Quiz questions to import (T-QZ-05). Windows often reports CSV as an Excel type. */
  csv: {
    types: ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain'],
    maxBytes: 1 * MB,
    accept: '.csv,text/csv',
  },
} as const;

export type FileKind = keyof typeof FILE_RULES;

/** Some browsers leave `type` empty (e.g. .mkv on Windows): fall back to the extension. */
const BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  webm: 'video/webm',
  csv: 'text/csv',
};

export function mimeTypeOf(file: { name: string; type: string }): string {
  if (file.type) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return BY_EXTENSION[extension] ?? '';
}

/** null when the file is fine, otherwise why not. */
export function checkFile(
  file: { name: string; type: string; size: number },
  kind: FileKind,
): 'type' | 'size' | 'empty' | null {
  const rule = FILE_RULES[kind];
  if (!(rule.types as readonly string[]).includes(mimeTypeOf(file))) return 'type';
  if (file.size === 0) return 'empty';
  if (file.size > rule.maxBytes) return 'size';
  return null;
}

/** Megabytes for messages ("up to 5 MB"). */
export function maxMegabytes(kind: FileKind): number {
  return FILE_RULES[kind].maxBytes / MB;
}
