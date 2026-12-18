import { describe, expect, it } from 'vitest';
import { parsePrice, percentChange, priceDraft } from './price';

describe('parsePrice', () => {
  it('reads amounts with separators and up to two decimals', () => {
    expect(parsePrice({ free: false, amount: '2,500' })).toEqual({ amount: 2500 });
    expect(parsePrice({ free: false, amount: ' 1499.50 ' })).toEqual({ amount: 1499.5 });
  });

  it('treats free as zero, whatever was typed', () => {
    expect(parsePrice({ free: true, amount: 'abc' })).toEqual({ amount: 0 });
  });

  it('explains what is wrong', () => {
    expect(parsePrice({ free: false, amount: '' })).toEqual({ problem: 'required' });
    expect(parsePrice({ free: false, amount: '0' })).toEqual({ problem: 'required' });
    expect(parsePrice({ free: false, amount: '12.345' })).toEqual({ problem: 'invalid' });
    expect(parsePrice({ free: false, amount: '-5' })).toEqual({ problem: 'invalid' });
    expect(parsePrice({ free: false, amount: '2000000' })).toEqual({ problem: 'tooHigh' });
  });
});

describe('priceDraft', () => {
  it('shows zero as free', () => {
    expect(priceDraft(0)).toEqual({ free: true, amount: '' });
    expect(priceDraft(2500)).toEqual({ free: false, amount: '2500' });
  });
});

describe('percentChange', () => {
  it('compares with the previous period', () => {
    expect(percentChange(1500, 1000)).toBe(50);
    expect(percentChange(500, 1000)).toBe(-50);
    expect(percentChange(500, 0)).toBeNull();
  });
});
