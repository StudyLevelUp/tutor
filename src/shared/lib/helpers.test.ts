import { describe, expect, it } from 'vitest';
import { formatMobile, isIdentifier, meetsPasswordRule, normalizeMobile } from './contact';
import { splitClock, splitDuration } from './format';
import { loginHref, safeReturnTo } from './return-to';

describe('safeReturnTo', () => {
  it('keeps same-app paths with their query', () => {
    expect(safeReturnTo('/courses/x?enrol=1')).toBe('/courses/x?enrol=1');
  });
  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'courses', '/a\tb', ''])(
    'rejects %j',
    (value) => {
      expect(safeReturnTo(value)).toBe('/');
    },
  );
  it('builds login links that round-trip', () => {
    const href = loginHref('/courses/x?enrol=1');
    expect(new URLSearchParams(href.split('?')[1]).get('returnTo')).toBe('/courses/x?enrol=1');
  });
});

describe('contact helpers', () => {
  it.each([
    ['0771234567', '+94771234567'],
    ['771234567', '+94771234567'],
    ['+94 77 123 4567', '+94771234567'],
    ['0094771234567', '+94771234567'],
    ['0112345678', null],
    ['07712345', null],
  ])('normalizes %s', (raw, expected) => {
    expect(normalizeMobile(raw)).toBe(expected);
  });
  it('accepts an email or a mobile as identifier', () => {
    expect(isIdentifier('a@b.lk')).toBe(true);
    expect(isIdentifier('077 123 4567')).toBe(true);
    expect(isIdentifier('nimal')).toBe(false);
  });
  it('follows the API password rule', () => {
    expect(meetsPasswordRule('abcdefg1')).toBe(true);
    expect(meetsPasswordRule('කඩවත123')).toBe(false); // too short
    expect(meetsPasswordRule('කඩවතගමපොල1')).toBe(true);
    expect(meetsPasswordRule('abcdefgh')).toBe(false);
    expect(meetsPasswordRule('12345678')).toBe(false);
  });
  it('formats a mobile for display', () => {
    expect(formatMobile('+94771234567')).toBe('077 123 4567');
  });
});

describe('durations', () => {
  it('rounds up to whole minutes', () => {
    expect(splitDuration(5880)).toEqual({ hours: 1, minutes: 38 });
    expect(splitDuration(61)).toEqual({ hours: 0, minutes: 2 });
    expect(splitDuration(3600)).toEqual({ hours: 1, minutes: 0 });
  });
  it('formats lesson clocks', () => {
    expect(splitClock(1260)).toEqual({ minutes: '21', seconds: '00' });
    expect(splitClock(65)).toEqual({ minutes: '1', seconds: '05' });
  });
});
