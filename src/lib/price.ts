/** Highest list price the API accepts (LKR). */
export const MAX_PRICE = 1_000_000;

/** What the price field holds: free, or a typed amount (kept as text while editing). */
export interface PriceDraft {
  free: boolean;
  amount: string;
}

export type PriceProblem = 'required' | 'invalid' | 'tooHigh';

/** A typed amount -> LKR, or why it is not usable. Commas and spaces are ignored. */
export function parsePrice(draft: PriceDraft): { amount: number } | { problem: PriceProblem } {
  if (draft.free) return { amount: 0 };
  const text = draft.amount.replace(/[,\s]/g, '');
  if (text === '') return { problem: 'required' };
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return { problem: 'invalid' };
  const amount = Number(text);
  if (amount <= 0) return { problem: 'required' };
  if (amount > MAX_PRICE) return { problem: 'tooHigh' };
  return { amount };
}

/** The draft that shows a saved price. */
export function priceDraft(amount: number): PriceDraft {
  return amount > 0 ? { free: false, amount: String(amount) } : { free: true, amount: '' };
}

/** Change in percent from `previous` to `current`; null when there is nothing to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
