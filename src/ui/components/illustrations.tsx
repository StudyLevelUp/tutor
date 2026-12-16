import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/*
 * DEMO illustrations (replace before launch): simple original SVGs in the
 * brand palette for empty states, errors and success screens. Decorative:
 * always paired with visible text.
 */

type IllustrationProps = ComponentProps<'svg'>;

function Frame({ className, children, ...props }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 160 120"
      aria-hidden="true"
      className={cn('h-28 w-auto', className)}
      {...props}
    >
      {children}
    </svg>
  );
}

/** An open book under a rising sun: welcome, empty catalogue. */
export function BookSunriseIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <circle cx="80" cy="58" r="30" fill="#FBF0E1" />
      <circle cx="80" cy="58" r="16" fill="#F0A20F" />
      <path d="M20 96h120" stroke="#E4E0D8" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M30 74c17-6 33-6 50 3 17-9 33-9 50-3v26c-17-6-33-6-50 3-17-9-33-9-50-3z"
        fill="#FFFFFF"
        stroke="#2F45C5"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M80 77v26" stroke="#2F45C5" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M42 84c8-2 16-2 26 2M92 86c10-4 18-4 26-2"
        stroke="#A9C9C7"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </Frame>
  );
}

/** A stack of books with a magnifier: no search results. */
export function SearchBooksIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <ellipse cx="72" cy="100" rx="52" ry="6" fill="#F2EFE9" />
      <rect x="30" y="76" width="80" height="18" rx="4" fill="#2F45C5" />
      <rect x="36" y="58" width="70" height="18" rx="4" fill="#F0A20F" />
      <rect
        x="28"
        y="40"
        width="74"
        height="18"
        rx="4"
        fill="#E3F0EF"
        stroke="#2F45C5"
        strokeWidth="2.5"
      />
      <circle cx="118" cy="44" r="16" fill="#FFFFFF" stroke="#24323A" strokeWidth="4" />
      <path d="M130 56l12 12" stroke="#24323A" strokeWidth="5" strokeLinecap="round" />
    </Frame>
  );
}

/** A cloud with a broken link: errors and offline. */
export function CloudIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <path
        d="M46 86a20 20 0 0 1 2-40 28 28 0 0 1 54-6 22 22 0 0 1 12 46z"
        fill="#E3F0EF"
        stroke="#2F45C5"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M68 66l-6 6a7 7 0 0 0 10 10l6-6M92 62l6-6a7 7 0 0 0-10-10l-6 6"
        stroke="#24323A"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M78 58l-3-6M84 74l3 6" stroke="#F0A20F" strokeWidth="3" strokeLinecap="round" />
    </Frame>
  );
}

/** A trophy with a check: success (enrolled, passed, completed). */
export function TrophyIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <circle cx="80" cy="56" r="44" fill="#FBF0E1" />
      <path d="M58 28h44v18a22 22 0 0 1-44 0z" fill="#F0A20F" />
      <path
        d="M58 34H46a12 12 0 0 0 14 16M102 34h12a12 12 0 0 1-14 16"
        stroke="#9A6424"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="74" y="66" width="12" height="14" fill="#9A6424" />
      <rect x="62" y="80" width="36" height="10" rx="3" fill="#2F45C5" />
      <path
        d="M70 44l7 7 13-14"
        stroke="#FFFFFF"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Frame>
  );
}
