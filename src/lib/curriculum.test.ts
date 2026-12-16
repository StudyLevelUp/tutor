import { describe, expect, it } from 'vitest';
import { formatClock, parseClock } from './clock';
import { editRules } from './edit-rules';

describe('formatClock', () => {
  it('shows minutes and seconds', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(59.9)).toBe('0:59');
  });

  it('adds hours for long videos', () => {
    expect(formatClock(3600)).toBe('1:00:00');
    expect(formatClock(3725)).toBe('1:02:05');
  });
});

describe('parseClock', () => {
  it('reads m:ss, mm:ss and h:mm:ss', () => {
    expect(parseClock('4:05')).toBe(245);
    expect(parseClock(' 12:30 ')).toBe(750);
    expect(parseClock('1:02:09')).toBe(3729);
    expect(parseClock('90:00')).toBe(5400);
  });

  it('reads plain seconds', () => {
    expect(parseClock('75')).toBe(75);
  });

  it('round-trips formatClock', () => {
    for (const seconds of [0, 9, 61, 599, 3600, 7325]) {
      expect(parseClock(formatClock(seconds))).toBe(seconds);
    }
  });

  it('rejects invalid times', () => {
    expect(parseClock('')).toBeNull();
    expect(parseClock('1:5')).toBeNull();
    expect(parseClock('1:60')).toBeNull();
    expect(parseClock('1:60:00')).toBeNull();
    expect(parseClock('abc')).toBeNull();
    expect(parseClock('-1:00')).toBeNull();
  });
});

describe('editRules', () => {
  it('locks everything while submitted', () => {
    expect(editRules('SUBMITTED')).toEqual({
      canEdit: false,
      canRestructure: false,
      restructureNeedsReview: false,
    });
  });

  it('allows only text edits on a published course', () => {
    expect(editRules('PUBLISHED')).toMatchObject({ canEdit: true, canRestructure: false });
  });

  it('flags structural changes on an unpublished course for review', () => {
    expect(editRules('UNPUBLISHED')).toMatchObject({
      canRestructure: true,
      restructureNeedsReview: true,
    });
  });

  it('allows everything on drafts', () => {
    for (const status of ['DRAFT', 'CHANGES_REQUESTED'] as const) {
      expect(editRules(status)).toEqual({
        canEdit: true,
        canRestructure: true,
        restructureNeedsReview: false,
      });
    }
  });
});
