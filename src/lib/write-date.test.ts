import { describe, expect, it } from 'vitest';
import { writeSinhalaDate } from './write-date';

const date = new Date('2027-02-14T20:00:00Z'); // 15 February, 1:30 in Sri Lanka

describe('writeSinhalaDate', () => {
  it('uses the everyday month names, not the Poya months', () => {
    expect(writeSinhalaDate(date, { dateStyle: 'long' })).toBe('2027 පෙබරවාරි 15');
    expect(writeSinhalaDate(date, { dateStyle: 'medium' })).toBe('2027 පෙබ 15');
    expect(writeSinhalaDate(date, { year: 'numeric', month: 'long' })).toBe('2027 පෙබරවාරි');
    expect(writeSinhalaDate(date, { day: 'numeric', month: 'long' })).toBe('පෙබරවාරි 15');
  });

  it('writes weekdays', () => {
    expect(writeSinhalaDate(date, { weekday: 'short' })).toBe('සඳුදා');
    expect(
      writeSinhalaDate(date, { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }),
    ).toBe('පෙබ 14, ඉරිදා');
  });
});
