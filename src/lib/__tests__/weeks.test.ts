import { describe, expect, it } from 'vitest';
import {
  calculateLifeWeeks,
  clampTargetYears,
  dateToWeekIndex,
  formatIdNumber,
  parseCalendarDate,
  validateDob,
} from '../weeks';
import { sanitizeSettings } from '../storage';

describe('calculateLifeWeeks — 8 mandatory PRD vectors', () => {
  const vectors: Array<{
    name: string;
    dob: string;
    today: string;
    targetYears: number;
    expected: {
      completedYears: number;
      weekInYear: number;
      passedWeeks: number;
      currentWeekNumber: number;
      remainingWeeks: number;
      totalWeeks: number;
      percentPassed: string;
    };
  }> = [
    {
      name: '#1 day of birth',
      dob: '2000-01-01',
      today: '2000-01-01',
      targetYears: 80,
      expected: {
        completedYears: 0,
        weekInYear: 0,
        passedWeeks: 0,
        currentWeekNumber: 1,
        remainingWeeks: 4159,
        totalWeeks: 4160,
        percentPassed: '0,0%',
      },
    },
    {
      name: '#2 exactly 7 days after birth',
      dob: '2000-01-01',
      today: '2000-01-08',
      targetYears: 80,
      expected: {
        completedYears: 0,
        weekInYear: 1,
        passedWeeks: 1,
        currentWeekNumber: 2,
        remainingWeeks: 4158,
        totalWeeks: 4160,
        percentPassed: '0,0%',
      },
    },
    {
      name: '#3 day 365 of leap birth year caps at weekInYear 51',
      dob: '2000-01-01',
      today: '2000-12-31',
      targetYears: 80,
      expected: {
        completedYears: 0,
        weekInYear: 51,
        passedWeeks: 51,
        currentWeekNumber: 52,
        remainingWeeks: 4108,
        totalWeeks: 4160,
        percentPassed: '1,2%',
      },
    },
    {
      name: '#4 first birthday exact alignment',
      dob: '2000-01-01',
      today: '2001-01-01',
      targetYears: 80,
      expected: {
        completedYears: 1,
        weekInYear: 0,
        passedWeeks: 52,
        currentWeekNumber: 53,
        remainingWeeks: 4107,
        totalWeeks: 4160,
        percentPassed: '1,3%',
      },
    },
    {
      name: '#5 30th birthday in 2026',
      dob: '1996-01-01',
      today: '2026-01-01',
      targetYears: 80,
      expected: {
        completedYears: 30,
        weekInYear: 0,
        passedWeeks: 1560,
        currentWeekNumber: 1561,
        remainingWeeks: 2599,
        totalWeeks: 4160,
        percentPassed: '37,5%',
      },
    },
    {
      name: '#6 leap birthday Feb 29 maps to Feb 28 in non-leap year',
      dob: '2000-02-29',
      today: '2001-02-28',
      targetYears: 80,
      expected: {
        completedYears: 1,
        weekInYear: 0,
        passedWeeks: 52,
        currentWeekNumber: 53,
        remainingWeeks: 4107,
        totalWeeks: 4160,
        percentPassed: '1,3%',
      },
    },
    {
      name: '#7 leap birthday Feb 29 waits for Feb 29 in next leap year',
      dob: '2000-02-29',
      today: '2004-02-28',
      targetYears: 80,
      expected: {
        completedYears: 3,
        weekInYear: 51,
        passedWeeks: 207,
        currentWeekNumber: 208,
        remainingWeeks: 3952,
        totalWeeks: 4160,
        percentPassed: '5,0%',
      },
    },
    {
      name: '#8 age exceeding targetYears caps passedWeeks and remainingWeeks = 0',
      dob: '1940-01-01',
      today: '2026-01-01',
      targetYears: 80,
      expected: {
        completedYears: 86,
        weekInYear: 0,
        passedWeeks: 4160,
        currentWeekNumber: 4160,
        remainingWeeks: 0,
        totalWeeks: 4160,
        percentPassed: '100,0%',
      },
    },
  ];

  it.each(vectors)('$name', ({ dob, today, targetYears, expected }) => {
    const result = calculateLifeWeeks(dob, today, targetYears);
    expect(result.completedYears).toBe(expected.completedYears);
    expect(result.weekInYear).toBe(expected.weekInYear);
    expect(result.passedWeeks).toBe(expected.passedWeeks);
    expect(result.currentWeekNumber).toBe(expected.currentWeekNumber);
    expect(result.remainingWeeks).toBe(expected.remainingWeeks);
    expect(result.totalWeeks).toBe(expected.totalWeeks);
    expect(result.percentPassed).toBe(expected.percentPassed);

    if (result.passedWeeks < result.totalWeeks) {
      expect(result.passedWeeks + 1 + result.remainingWeeks).toBe(result.totalWeeks);
      expect(result.exceededTarget).toBe(false);
    } else {
      expect(result.exceededTarget).toBe(true);
    }
  });
});

describe('date parsing, validation, and milestone mapping', () => {
  it('rejects impossible calendar dates', () => {
    expect(parseCalendarDate('2021-02-29')).toBeNull();
    expect(parseCalendarDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseCalendarDate('2025-13-01')).toBeNull();
    expect(parseCalendarDate('99-01-01')).toBeNull();
  });

  it('validates dob range 1900-01-01 <= dob <= today', () => {
    expect(validateDob('1899-12-31', '2026-12-08').valid).toBe(false);
    expect(validateDob('2026-12-09', '2026-12-08').valid).toBe(false);
    expect(validateDob('1900-01-01', '2026-12-08').valid).toBe(true);
    expect(validateDob('2026-12-08', '2026-12-08').valid).toBe(true);
  });

  it('clamps targetYears between 40 and 120', () => {
    expect(clampTargetYears(10)).toBe(40);
    expect(clampTargetYears(150)).toBe(120);
    expect(clampTargetYears(80.4)).toBe(80);
  });

  it('maps milestones inside [0, totalWeeks - 1] and rejects pre-birth or past-target dates', () => {
    expect(dateToWeekIndex('2000-01-01', '1999-12-31', 80)).toBeNull();
    expect(dateToWeekIndex('2000-01-01', '2000-01-01', 80)).toBe(0);
    expect(dateToWeekIndex('2000-01-01', '2020-01-01', 80)).toBe(20 * 52);
    expect(dateToWeekIndex('2000-01-01', '2090-01-01', 80)).toBeNull();
  });

  it('formats id-ID thousand separators cleanly', () => {
    expect(formatIdNumber(4160)).toBe('4.160');
  });

  it('sanitizes malformed stored settings safely', () => {
    const clean = sanitizeSettings({
      dob: 'invalid-date',
      targetYears: 999,
      theme: 'unknown',
      milestones: new Array(12).fill(0).map((_, i) => ({
        id: String(i),
        date: '2010-01-01',
        label: 'A'.repeat(40),
        colorRole: 'invalid',
      })),
    });

    expect(clean.dob).toBe('1999-01-01');
    expect(clean.targetYears).toBe(120);
    expect(clean.theme).toBe('manifesto-warm');
    expect(clean.milestones).toHaveLength(8);
    expect(clean.milestones[0]?.label).toHaveLength(24);
    expect(clean.milestones[0]?.colorRole).toBe('accent');
  });
});
