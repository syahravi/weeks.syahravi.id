/** Pure calendar-date and 52-weeks-per-year life calculation utilities. */

export interface CalendarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export interface LifeWeeksResult {
  totalWeeks: number;
  completedYears: number;
  weekInYear: number; // 0..51
  passedWeeks: number; // 0..totalWeeks
  currentWeekNumber: number; // 1-indexed for UI (capped at totalWeeks)
  remainingWeeks: number; // exclusive of current week when passedWeeks < totalWeeks
  percentNumber: number; // 0..100 rounded to 1 decimal
  percentPassed: string; // e.g. "37,5%"
  exceededTarget: boolean;
}

export type DobValidationResult =
  | { valid: true; parsed: CalendarDate }
  | { valid: false; error: string };

export const MIN_DOB_STR = '1900-01-01';
export const DEFAULT_DOB_STR = '1999-01-01';
export const MIN_TARGET_YEARS = 40;
export const MAX_TARGET_YEARS = 120;
export const DEFAULT_TARGET_YEARS = 80;
export const WEEKS_PER_YEAR = 52;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ID_PERCENT_FORMATTER = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Parse a strict YYYY-MM-DD calendar date without local timezone shifts. */
export function parseCalendarDate(value: string): CalendarDate | null {
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/** Format a CalendarDate back to YYYY-MM-DD. */
export function formatCalendarDate(date: CalendarDate): string {
  const y = String(date.year).padStart(4, '0');
  const m = String(date.month).padStart(2, '0');
  const d = String(date.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Return today's local calendar date formatted as YYYY-MM-DD. */
export function getTodayDateString(now: Date = new Date()): string {
  return formatCalendarDate({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

/** Compare two calendar dates (-1, 0, 1). */
export function compareCalendarDates(a: CalendarDate, b: CalendarDate): number {
  if (a.year !== b.year) return a.year < b.year ? -1 : 1;
  if (a.month !== b.month) return a.month < b.month ? -1 : 1;
  if (a.day !== b.day) return a.day < b.day ? -1 : 1;
  return 0;
}

/** Convert a CalendarDate into an integer UTC day number. */
export function dateToUtcDayNumber(date: CalendarDate): number {
  return Math.floor(Date.UTC(date.year, date.month - 1, date.day) / MS_PER_DAY);
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Determine the birthday date in a given year.
 * Feb 29 maps to Feb 28 in non-leap years and stays Feb 29 in leap years.
 */
export function birthdayInYear(dob: CalendarDate, year: number): CalendarDate {
  if (dob.month === 2 && dob.day === 29 && !isLeapYear(year)) {
    return { year, month: 2, day: 28 };
  }
  return { year, month: dob.month, day: dob.day };
}

/** Validate YYYY-MM-DD birth date against 1900-01-01 .. today. */
export function validateDob(dobStr: string, todayStr: string): DobValidationResult {
  const parsed = parseCalendarDate(dobStr);
  if (!parsed) {
    return { valid: false, error: 'Format tanggal belum valid (YYYY-MM-DD).' };
  }

  const minDob = parseCalendarDate(MIN_DOB_STR)!;
  if (compareCalendarDates(parsed, minDob) < 0) {
    return { valid: false, error: 'Tanggal lahir minimal 01/01/1900.' };
  }

  const today = parseCalendarDate(todayStr);
  if (today && compareCalendarDates(parsed, today) > 0) {
    return { valid: false, error: 'Tanggal lahir tidak bisa di masa depan.' };
  }

  return { valid: true, parsed };
}

/** Clamp and round targetYears into [40, 120]. */
export function clampTargetYears(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_TARGET_YEARS;
  const rounded = Math.round(value);
  return Math.min(MAX_TARGET_YEARS, Math.max(MIN_TARGET_YEARS, rounded));
}

/** Format an integer with id-ID thousand separators (e.g. 4.160). */
export function formatIdNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

/** Format a 1-decimal percentage string in id-ID locale (e.g. "37,5%"). */
export function formatPercentId(percentRoundedToTenth: number): string {
  return `${ID_PERCENT_FORMATTER.format(percentRoundedToTenth)}%`;
}

/**
 * Compute uncapped completedYears and weekInYear between dob and targetDate.
 * Returns null if targetDate < dob or if either date fails parsing.
 */
export function computeWeekPosition(
  dobStr: string,
  targetDateStr: string,
): { completedYears: number; weekInYear: number; rawWeekIndex: number } | null {
  const dob = parseCalendarDate(dobStr);
  const target = parseCalendarDate(targetDateStr);
  if (!dob || !target) return null;
  if (compareCalendarDates(target, dob) < 0) return null;

  let completedYears = target.year - dob.year;
  if (compareCalendarDates(target, birthdayInYear(dob, target.year)) < 0) {
    completedYears -= 1;
  }

  const lastBirthday = birthdayInYear(dob, dob.year + completedYears);
  const daysSinceBirthday = dateToUtcDayNumber(target) - dateToUtcDayNumber(lastBirthday);
  const weekInYear = Math.min(51, Math.max(0, Math.floor(daysSinceBirthday / 7)));
  const rawWeekIndex = completedYears * WEEKS_PER_YEAR + weekInYear;

  return { completedYears, weekInYear, rawWeekIndex };
}

/** Map a milestone date string onto a 0-based grid week index, or null if out of range. */
export function dateToWeekIndex(
  dobStr: string,
  milestoneDateStr: string,
  targetYears: number,
): number | null {
  const clampedYears = clampTargetYears(targetYears);
  const totalWeeks = clampedYears * WEEKS_PER_YEAR;
  const pos = computeWeekPosition(dobStr, milestoneDateStr);
  if (!pos) return null;
  if (pos.rawWeekIndex < 0 || pos.rawWeekIndex >= totalWeeks) return null;
  return pos.rawWeekIndex;
}

/** Calculate full life-in-weeks statistics for the given DOB, reference date, and target years. */
export function calculateLifeWeeks(
  dobStr: string,
  todayStr: string,
  targetYears: number = DEFAULT_TARGET_YEARS,
): LifeWeeksResult {
  const years = clampTargetYears(targetYears);
  const totalWeeks = years * WEEKS_PER_YEAR;
  const pos = computeWeekPosition(dobStr, todayStr);

  if (!pos) {
    return {
      totalWeeks,
      completedYears: 0,
      weekInYear: 0,
      passedWeeks: 0,
      currentWeekNumber: 1,
      remainingWeeks: Math.max(0, totalWeeks - 1),
      percentNumber: 0,
      percentPassed: formatPercentId(0),
      exceededTarget: false,
    };
  }

  const passedWeeks = Math.min(totalWeeks, Math.max(0, pos.rawWeekIndex));
  const currentWeekNumber = passedWeeks < totalWeeks ? passedWeeks + 1 : totalWeeks;
  const remainingWeeks = Math.max(0, totalWeeks - passedWeeks - 1);
  const rawPct = totalWeeks > 0 ? Math.min(100, (passedWeeks / totalWeeks) * 100) : 0;
  const percentNumber = Math.round(rawPct * 10) / 10;

  return {
    totalWeeks,
    completedYears: pos.completedYears,
    weekInYear: pos.weekInYear,
    passedWeeks,
    currentWeekNumber,
    remainingWeeks,
    percentNumber,
    percentPassed: formatPercentId(percentNumber),
    exceededTarget: pos.rawWeekIndex >= totalWeeks,
  };
}
