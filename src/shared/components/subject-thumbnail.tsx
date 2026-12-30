import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';

const AXIS = '#8F8F86';
const SOFT = '#C9C9C0';
const mark = { stroke: 'var(--color-highlight)', strokeWidth: 3.5 };

const projectile = (
  <>
    <path d="M60 140H270M60 140V30" stroke={AXIS} />
    <path d="M60 140Q155 -40 250 140" strokeDasharray="5 7" />
    <path d="M60 140L92 86M92 86l-2 11M92 86l-10 5" {...mark} />
  </>
);
const tangent = (
  <>
    <path d="M60 145H270M60 145V30" stroke={AXIS} />
    <path d="M72 128C130 128 150 40 256 40" />
    <path d="M92 136L190 40" {...mark} />
  </>
);
const balance = (
  <>
    <path d="M160 60l-40 80h80zM70 60h180" />
    <path d="M80 60v40M80 100l-7-10M80 100l7-10" {...mark} />
    <path d="M240 60v40M240 100l-7-10M240 100l7-10" stroke={SOFT} />
  </>
);
const wave = (
  <>
    <path d="M40 90H280" stroke={AXIS} />
    <path d="M40 90C60 30 80 30 100 90S140 150 160 90 200 30 220 90 260 150 280 90" />
    <path d="M70 45H190M70 38v14M190 38v14" {...mark} />
  </>
);
const force = (
  <>
    <path d="M50 130H270" stroke={AXIS} />
    <path d="M100 80h60v50h-60z" />
    <path d="M160 105h70M230 105l-12-8M230 105l-12 8" {...mark} />
  </>
);
const benzene = (
  <>
    <path d="M130 50l35 20v40l-35 20-35-20V70z" />
    <path d="M130 62l24 14M154 105l-24 14M106 76v28" stroke={SOFT} />
    <path d="M165 70l30-17M212 40a11 11 0 1 0 .1 0M232 32v20M246 32v20M232 42h14" {...mark} />
  </>
);
const flask = (
  <>
    <path d="M142 34h36M148 34v40l-40 66h104l-40-66V34" />
    <path d="M126 112h68" {...mark} />
    <path d="M150 126h.1M168 124h.1M160 98h.1M172 86h.1" stroke={SOFT} strokeWidth="5" />
  </>
);
const cell = (
  <>
    <path d="M160 32c56 0 92 26 92 58s-36 58-92 58-92-26-92-58 36-58 92-58z" />
    <circle cx="148" cy="88" r="24" {...mark} />
    <path
      d="M200 70c8-6 18-4 22 2M202 112c8 6 18 2 20-4M96 108c4 8 14 10 20 6M100 66h.1M186 46h.1"
      stroke={SOFT}
    />
  </>
);
const helix = (
  <>
    <path d="M60 60C95 60 95 120 130 120S165 60 200 60 235 120 270 120" />
    <path d="M60 120C95 120 95 60 130 60S165 120 200 120 235 60 270 60" stroke={SOFT} />
    <path d="M72 64v52M130 60v60M200 60v60M258 64v52" {...mark} />
  </>
);
const book = (
  <>
    <path d="M160 58c-18-14-44-18-70-16v84c26-2 52 2 70 16 18-14 44-18 70-16V42c-26-2-52 2-70 16zM160 58v84" />
    <path d="M178 76l36-6" {...mark} />
    <path d="M178 94l36-6M178 112l22-4M106 70l36 6M106 88l36 6M106 106l36 6" stroke={SOFT} />
  </>
);

const DRAWINGS: Record<string, readonly ReactNode[]> = {
  COMBINED_MATHS: [projectile, tangent, balance],
  PHYSICS: [wave, force],
  CHEMISTRY: [benzene, flask],
  BIOLOGY: [cell, helix],
};

/**
 * Cover used when a course has no picture of its own: a small blackboard
 * drawing from the subject, white lines with one yellow mark. `seed` (the
 * course id) picks between a subject's drawings, so a list is not all alike.
 */
export function SubjectThumbnail({
  subject,
  seed = 0,
  className,
}: {
  subject: { code: string } | null;
  seed?: string | number;
  className?: string;
}) {
  const options = DRAWINGS[subject?.code ?? ''] ?? [book];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('block h-full w-full bg-stage', className)}
    >
      {options[(Number(seed) || 0) % options.length]}
    </svg>
  );
}
