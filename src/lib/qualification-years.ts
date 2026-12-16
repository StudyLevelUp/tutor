/**
 * T-QUA-08 year rules, the same as the API's (qualification-rules.ts there):
 * years from 1950, a start year not in the future, an end year not before the
 * start and at most 10 years ahead, and no end year while still studying.
 */
export const EARLIEST_YEAR = 1950;
export const MAX_YEARS_AHEAD = 10;

export type YearProblem =
  | { field: 'startYear'; reason: 'range'; min: number; max: number }
  | { field: 'endYear'; reason: 'required' | 'beforeStart' }
  | { field: 'endYear'; reason: 'range'; min: number; max: number };

export function qualificationYearProblem(
  values: { startYear: number; endYear: number | null; isCurrentlyStudying: boolean },
  currentYear: number,
): YearProblem | null {
  if (values.startYear < EARLIEST_YEAR || values.startYear > currentYear) {
    return { field: 'startYear', reason: 'range', min: EARLIEST_YEAR, max: currentYear };
  }
  if (values.isCurrentlyStudying) return null;
  if (values.endYear === null) return { field: 'endYear', reason: 'required' };
  if (values.endYear < values.startYear) return { field: 'endYear', reason: 'beforeStart' };
  if (values.endYear > currentYear + MAX_YEARS_AHEAD) {
    return {
      field: 'endYear',
      reason: 'range',
      min: values.startYear,
      max: currentYear + MAX_YEARS_AHEAD,
    };
  }
  return null;
}

/** Achievements: an optional year between 1950 and this year. */
export function achievementYearValid(year: number | null, currentYear: number): boolean {
  return year === null || (year >= EARLIEST_YEAR && year <= currentYear);
}
