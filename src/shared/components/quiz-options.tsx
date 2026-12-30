import { cn } from '@/ui/lib/utils';

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export interface QuizOptionItem {
  id: string;
  optionText: string | null;
  imageUrl: string | null;
}

/**
 * The answer options of a quiz question as large radio cards with A-E
 * letters (S-QZ-03). Used by the student attempt and the tutor's
 * "Preview as student" (T-QZ-06), so both look the same.
 */
export function QuizOptions({
  name,
  options,
  selectedId,
  onSelect,
  disabled = false,
  label,
  optionLabel,
}: {
  /** Radio group name, unique per question. */
  name: string;
  options: readonly QuizOptionItem[];
  selectedId: string | null;
  onSelect: (optionId: string) => void;
  disabled?: boolean;
  /** Accessible name of the group, e.g. "Question 2 of 10". */
  label: string;
  /** Accessible name of an option without text, e.g. "Option B". */
  optionLabel: (letter: string) => string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-3">
      {options.map((option, position) => {
        const selected = selectedId === option.id;
        const letter = OPTION_LETTERS[position] ?? String(position + 1);
        return (
          <label
            key={option.id}
            className={cn(
              'flex min-h-14 cursor-pointer items-center gap-4 rounded-card border-2 bg-surface p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2',
              selected
                ? 'border-primary bg-primary-soft'
                : 'border-border hover:border-border-strong',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={selected}
              disabled={disabled}
              onChange={() => {
                onSelect(option.id);
              }}
              className="sr-only"
              aria-label={option.optionText ? undefined : optionLabel(letter)}
            />
            <span
              aria-hidden="true"
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full border-2 font-semibold',
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border text-text-muted',
              )}
            >
              {letter}
            </span>
            <span className="flex min-w-0 flex-col gap-2">
              {option.optionText ? (
                <span className="text-base break-words md:text-lg">{option.optionText}</span>
              ) : null}
              {option.imageUrl ? (
                // Signed, short-lived URL: next/image can't optimise it.
                <img src={option.imageUrl} alt="" className="max-h-48 w-auto rounded-control" />
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
