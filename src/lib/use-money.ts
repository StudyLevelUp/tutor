'use client';

import { useFormatter } from 'next-intl';
import { useCallback } from 'react';

/**
 * Formats LKR amounts for the current language: "LKR 2,500" (cents only when
 * there are any). `compact` gives "LKR 12K" for chart axes and tight tiles.
 */
export function useMoney() {
  const format = useFormatter();
  return useCallback(
    (amount: number, { compact = false }: { compact?: boolean } = {}) =>
      format.number(amount, {
        style: 'currency',
        currency: 'LKR',
        currencyDisplay: 'code',
        ...(compact
          ? { notation: 'compact', maximumFractionDigits: 1 }
          : { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }),
      }),
    [format],
  );
}
