import { Atom, BookOpen, Dna, FlaskConical, Sigma, type LucideIcon } from 'lucide-react';

const SUBJECT_STYLE: Record<string, { icon: LucideIcon; className: string }> = {
  COMBINED_MATHS: { icon: Sigma, className: 'bg-subject-maths' },
  PHYSICS: { icon: Atom, className: 'bg-subject-physics' },
  CHEMISTRY: { icon: FlaskConical, className: 'bg-subject-chemistry' },
  BIOLOGY: { icon: Dna, className: 'bg-subject-biology' },
};
const FALLBACK = { icon: BookOpen, className: 'bg-subject-other' };

/** The icon and background class of a subject, for covers and subject tiles. */
export function subjectVisual(code: string): { icon: LucideIcon; className: string } {
  return SUBJECT_STYLE[code] ?? FALLBACK;
}
