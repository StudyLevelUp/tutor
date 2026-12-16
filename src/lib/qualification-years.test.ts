import { describe, expect, it } from 'vitest';
import { achievementYearValid, qualificationYearProblem } from './qualification-years';

const NOW = 2026;

describe('qualification years (T-QUA-08)', () => {
  it('accepts a finished and a current qualification', () => {
    expect(
      qualificationYearProblem({ startYear: 2010, endYear: 2014, isCurrentlyStudying: false }, NOW),
    ).toBeNull();
    expect(
      qualificationYearProblem({ startYear: 2024, endYear: null, isCurrentlyStudying: true }, NOW),
    ).toBeNull();
    expect(
      qualificationYearProblem({ startYear: 2024, endYear: 2036, isCurrentlyStudying: false }, NOW),
    ).toBeNull();
  });
  it('rejects a start year out of range', () => {
    expect(
      qualificationYearProblem({ startYear: 1949, endYear: 1950, isCurrentlyStudying: false }, NOW)
        ?.field,
    ).toBe('startYear');
    expect(
      qualificationYearProblem({ startYear: 2027, endYear: null, isCurrentlyStudying: true }, NOW)
        ?.field,
    ).toBe('startYear');
  });
  it('needs an end year not before the start, unless still studying', () => {
    expect(
      qualificationYearProblem({ startYear: 2010, endYear: null, isCurrentlyStudying: false }, NOW),
    ).toEqual({ field: 'endYear', reason: 'required' });
    expect(
      qualificationYearProblem({ startYear: 2010, endYear: 2009, isCurrentlyStudying: false }, NOW),
    ).toEqual({ field: 'endYear', reason: 'beforeStart' });
    expect(
      qualificationYearProblem({ startYear: 2010, endYear: 2037, isCurrentlyStudying: false }, NOW)
        ?.reason,
    ).toBe('range');
  });
  it('checks achievement years', () => {
    expect(achievementYearValid(null, NOW)).toBe(true);
    expect(achievementYearValid(2020, NOW)).toBe(true);
    expect(achievementYearValid(2027, NOW)).toBe(false);
    expect(achievementYearValid(1900, NOW)).toBe(false);
  });
});
