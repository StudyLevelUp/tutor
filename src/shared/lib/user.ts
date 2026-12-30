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

/** One or two letters for a photo's place: "Tharushi Silva" gives TS. */
export function initials(name: string | null): string {
  const words = name?.trim().split(/\s+/) ?? [];
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return `${initial(words[0] ?? null)}${last ? initial(last) : ''}`;
}

/** First user-perceived character (a Sinhala letter can be several code points). */
export function initial(name: string | null): string {
  if (!name) return '?';
  const first = new Intl.Segmenter().segment(name)[Symbol.iterator]().next().value;
  return first ? first.segment.toLocaleUpperCase() : '?';
}
