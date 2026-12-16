import { cn } from '@/ui/lib/utils';
import { Check, Circle } from 'lucide-react';

/** Live hint under a new-password field: which parts of the rule are met. */
export function PasswordChecklist({
  value,
  labels,
}: {
  value: string;
  labels: { length: string; letter: string; number: string };
}) {
  const rules = [
    { key: 'length', met: value.length >= 8, label: labels.length },
    { key: 'letter', met: /\p{L}/u.test(value), label: labels.letter },
    { key: 'number', met: /\d/.test(value), label: labels.number },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-live="polite">
      {rules.map((rule) => (
        <li
          key={rule.key}
          className={cn(
            'inline-flex items-center gap-1',
            rule.met ? 'text-success' : 'text-text-muted',
          )}
        >
          {rule.met ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Circle aria-hidden="true" className="size-3" />
          )}
          {rule.label}
        </li>
      ))}
    </ul>
  );
}
