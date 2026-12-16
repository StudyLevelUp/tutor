import type { MeResponseDto } from '@/api/auth';

/** The name to greet a student by; falls back to nothing (never to the email). */
export function displayName(user: MeResponseDto | null): string | null {
  const name = user?.fullName?.trim();
  return name === undefined || name === '' ? null : name;
}

/** First name only, for greetings ("Welcome back, Nimal"). */
export function firstName(user: MeResponseDto | null): string | null {
  return displayName(user)?.split(/\s+/)[0] ?? null;
}

/** First user-perceived character (a Sinhala letter can be several code points). */
export function initial(name: string | null): string {
  if (!name) return '?';
  const first = new Intl.Segmenter().segment(name)[Symbol.iterator]().next().value;
  return first ? first.segment.toLocaleUpperCase() : '?';
}
