'use client';

import { FieldMessage, Input, Label, RadioOption } from '@/ui/components/form-controls';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { MAX_PRICE, type PriceDraft, type PriceProblem } from '@/lib/price';

/** The list price in LKR, with its hint and problem. */
export function PriceAmount({
  value,
  problem,
  disabled = false,
  large = false,
  onChange,
}: {
  value: string;
  problem?: PriceProblem | null;
  disabled?: boolean;
  /** The Pricing page: the amount is the main thing to read. */
  large?: boolean;
  onChange: (amount: string) => void;
}) {
  const t = useTranslations('pricing.field');
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{t('amount')}</Label>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="2500"
        disabled={disabled}
        className={cn(
          'tabular-nums',
          large
            ? 'min-h-14 border-text text-[1.75rem] font-semibold tracking-[-0.02em] placeholder:font-normal md:text-[1.75rem]'
            : 'max-w-xs',
        )}
        value={value}
        aria-describedby={problem ? `${errorId} ${hintId}` : hintId}
        {...(problem ? { 'aria-invalid': true as const } : {})}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {problem ? (
        <FieldMessage id={errorId} tone="error">
          {t(`problems.${problem}`, { max: MAX_PRICE.toLocaleString('en-US') })}
        </FieldMessage>
      ) : null}
      <FieldMessage id={hintId}>{t('amountHint')}</FieldMessage>
    </div>
  );
}

/** Free or paid, and the price: the last step of Create course. */
export function PriceField({
  value,
  onChange,
  problem,
}: {
  value: PriceDraft;
  onChange: (next: PriceDraft) => void;
  problem?: PriceProblem | null;
}) {
  const t = useTranslations('pricing.field');
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="sr-only">{t('legend')}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['paid', 'free'] as const).map((kind) => {
          const checked = kind === 'free' ? value.free : !value.free;
          return (
            <RadioOption
              key={kind}
              name={`${id}-kind`}
              label={t(kind)}
              hint={t(`${kind}Hint`)}
              checked={checked}
              onChange={() => {
                onChange({ ...value, free: kind === 'free' });
              }}
              className={cn(
                'rounded-control border bg-surface p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                checked ? 'border-text ring-1 ring-text' : 'border-border-strong',
              )}
            />
          );
        })}
      </div>
      {value.free ? null : (
        <PriceAmount
          value={value.amount}
          problem={problem}
          onChange={(amount) => {
            onChange({ ...value, amount });
          }}
        />
      )}
    </fieldset>
  );
}
