'use client';

import { cn } from '@/ui/lib/utils';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { bandLabel, niceAxis } from '@/lib/chart-axis';

/**
 * Quiz score distribution (T-INS-03): submitted attempts per 10-point band,
 * one hue, with the pass mark as a reference line. Hover or focus a bar for
 * its value; the same numbers are in a table for screen readers and print.
 */
export function ScoreChart({
  buckets,
  passMark,
  quizTitle,
}: {
  buckets: readonly number[];
  passMark: number | null;
  quizTitle: string;
}) {
  const t = useTranslations('insights.chart');
  const format = useFormatter();
  const [active, setActive] = useState<number | null>(null);
  const total = buckets.reduce((sum, count) => sum + count, 0);
  const { top, step } = niceAxis(Math.max(...buckets, 0));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const tooltipOf = (index: number) =>
    t('tooltip', {
      band: bandLabel(index),
      count: buckets[index] ?? 0,
      percent: total ? Math.round(((buckets[index] ?? 0) / total) * 100) : 0,
    });

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-col">
        <span className="font-semibold">{t('title', { quiz: quizTitle })}</span>
        <span className="text-sm text-text-muted">{t('subtitle', { count: total })}</span>
      </figcaption>

      <div aria-hidden="true" className="flex gap-2">
        {/* y axis */}
        <div className="relative h-52 w-8 shrink-0 text-right text-xs text-text-muted tabular-nums">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0"
              style={{ bottom: `${String((tick / top) * 100)}%`, transform: 'translateY(50%)' }}
            >
              {format.number(tick)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="relative h-52">
            {/* recessive gridlines */}
            {ticks.map((tick) => (
              <span
                key={tick}
                className={cn(
                  'absolute inset-x-0 border-t',
                  tick === 0 ? 'border-text-muted/50' : 'border-border/70',
                )}
                style={{ bottom: `${String((tick / top) * 100)}%` }}
              />
            ))}
            {/* bars: 2px gaps, rounded data end, anchored to the baseline */}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {buckets.map((count, index) => (
                <div
                  key={index}
                  className="group relative flex h-full flex-1 items-end"
                  onPointerEnter={() => {
                    setActive(index);
                  }}
                  onPointerLeave={() => {
                    setActive(null);
                  }}
                >
                  <span
                    className={cn(
                      'block w-full rounded-t-[4px] bg-chart transition-opacity',
                      active !== null && active !== index && 'opacity-50',
                    )}
                    style={{ height: count ? `${String((count / top) * 100)}%` : '0' }}
                  />
                  {active === index ? (
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-control bg-text px-2 py-1 text-xs whitespace-nowrap text-surface shadow-raised">
                      {tooltipOf(index)}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
            {passMark !== null ? (
              <div
                className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-text"
                style={{ left: `${String(passMark)}%` }}
              >
                <span className="absolute -top-1 left-1 rounded bg-surface/90 px-1 text-xs font-medium whitespace-nowrap">
                  {t('passMark', { value: passMark })}
                </span>
              </div>
            ) : null}
          </div>
          {/* x axis */}
          <div className="flex gap-[2px] text-center text-[0.7rem] text-text-muted tabular-nums">
            {buckets.map((_, index) => (
              <span key={index} className="min-w-0 flex-1 truncate">
                {bandLabel(index)}
              </span>
            ))}
          </div>
          <p className="text-center text-xs text-text-muted">{t('xAxis')}</p>
        </div>
      </div>

      {/* keyboard and screen-reader access to the same values */}
      <details className="text-sm">
        <summary className="cursor-pointer text-text underline underline-offset-4 hover:no-underline">
          {t('showTable')}
        </summary>
        <table className="mt-2 w-full max-w-sm text-left">
          <caption className="sr-only">{t('title', { quiz: quizTitle })}</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-1 pr-4 font-semibold">
                {t('band')}
              </th>
              <th scope="col" className="py-1 pr-4 text-right font-semibold">
                {t('attempts')}
              </th>
              <th scope="col" className="py-1 text-right font-semibold">
                {t('share')}
              </th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((count, index) => (
              <tr key={index} className="border-b border-border/60">
                <th scope="row" className="py-1 pr-4 font-normal tabular-nums">
                  {bandLabel(index)}%
                </th>
                <td className="py-1 pr-4 text-right tabular-nums">{format.number(count)}</td>
                <td className="py-1 text-right tabular-nums">
                  {total ? `${String(Math.round((count / total) * 100))}%` : '–'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
