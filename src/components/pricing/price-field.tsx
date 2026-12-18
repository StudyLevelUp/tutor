'use client';

import { FieldMessage, Input, Label } from '@/ui/components/form-controls';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { MAX_PRICE, type PriceDraft, type PriceProblem } from '@/lib/price';

/**
 * Free or paid, and the list price in LKR. Used by Create course and the
 * course's Pricing page.
 */
export function PriceField({
  value,
  onChange,
  problem,
  disabled = false,
  onEnter,
}: {
  value: PriceDraft;
  onChange: (next: PriceDraft) => void;
  problem?: PriceProblem | null;
  disabled?: boolean;
  /** Enter in the amount box (instead of submitting a surrounding form). */
  onEnter?: () => void;
}) {
  const t = useTranslations('pricing.field');
  const id = useId();
  const amountId = `${id}-amount`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <fieldset className="flex flex-col gap-4" disabled={disabled}>
      <legend className="sr-only">{t('legend')}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['paid', 'free'] as const).map((kind) => {
          const checked = kind === 'free' ? value.free : !value.free;
          return (
            <label
              key={kind}
              className={cn(
                'flex cursor-pointer flex-col gap-1 rounded-control border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                checked
                  ? 'border-primary bg-primary-soft/60'
                  : 'border-border hover:bg-surface-muted',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name={`${id}-kind`}
                  className="size-4 accent-primary"
                  checked={checked}
                  onChange={() => {
                    onChange({ ...value, free: kind === 'free' });
                  }}
                />
                {t(kind)}
              </span>
              <span className="text-sm text-text-muted">{t(`${kind}Hint`)}</span>
            </label>
          );
        })}
      </div>

      {value.free ? null : (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={amountId}>{t('amount')}</Label>
          <div className="flex max-w-xs items-stretch">
            <span
              aria-hidden="true"
              className="inline-flex items-center rounded-l-control border border-r-0 border-border bg-surface-muted px-3 font-medium text-text-muted"
            >
              LKR
            </span>
            <Input
              id={amountId}
              inputMode="decimal"
              autoComplete="off"
              placeholder="2500"
              className="rounded-l-none tabular-nums"
              value={value.amount}
              aria-describedby={problem ? `${errorId} ${hintId}` : hintId}
              {...(problem ? { 'aria-invalid': true as const } : {})}
              onChange={(event) => {
                onChange({ ...value, amount: event.target.value });
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && onEnter) {
                  event.preventDefault();
                  onEnter();
                }
              }}
            />
          </div>
          {problem ? (
            <FieldMessage id={errorId} tone="error">
              {t(`problems.${problem}`, { max: MAX_PRICE.toLocaleString('en-US') })}
            </FieldMessage>
          ) : null}
          <FieldMessage id={hintId}>{t('amountHint')}</FieldMessage>
        </div>
      )}
    </fieldset>
  );
}
