/**
 * Sinhala dates. Not left to the browser or the server: many browsers have no
 * Sinhala and show English, and newer ones name the months after the Poya days
 * ("නවම්" for February), so the two would also not agree with each other.
 */
const MONTHS = [
  'ජනවාරි',
  'පෙබරවාරි',
  'මාර්තු',
  'අප්‍රේල්',
  'මැයි',
  'ජූනි',
  'ජූලි',
  'අගෝස්තු',
  'සැප්තැම්බර්',
  'ඔක්තෝබර්',
  'නොවැම්බර්',
  'දෙසැම්බර්',
];
const SHORT_MONTHS = [
  'ජන',
  'පෙබ',
  'මාර්තු',
  'අප්‍රේල්',
  'මැයි',
  'ජූනි',
  'ජූලි',
  'අගෝ',
  'සැප්',
  'ඔක්',
  'නොවැ',
  'දෙසැ',
];
/** From Sunday. */
const WEEKDAYS = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
const SHORT_WEEKDAYS = ['ඉරිදා', 'සඳුදා', 'අඟහ', 'බදාදා', 'බ්‍රහස්', 'සිකු', 'සෙන'];

/** The parts of Intl.DateTimeFormatOptions the app uses. */
export interface DateOptions {
  dateStyle?: 'long' | 'medium';
  year?: 'numeric';
  month?: 'long' | 'short';
  day?: 'numeric';
  weekday?: 'long' | 'short';
  /** Sri Lanka, unless the date is a plain calendar day in UTC. */
  timeZone?: 'UTC';
}

/** "2027 පෙබරවාරි 15", "2027 පෙබරවාරි", "පෙබ 15" or "පෙබ 15, සඳුදා". */
export function writeSinhalaDate(date: Date, options: DateOptions): string {
  const { dateStyle, timeZone = 'Asia/Colombo' } = options;
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', { timeZone })
    .format(date)
    .split('-')
    .map(Number) as [number, number, number];
  const monthStyle = dateStyle ? (dateStyle === 'long' ? 'long' : 'short') : options.month;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const calendar = [
    dateStyle || options.year ? String(year) : null,
    monthStyle ? (monthStyle === 'long' ? MONTHS : SHORT_MONTHS)[month - 1] : null,
    dateStyle || options.day ? String(day) : null,
  ]
    .filter(Boolean)
    .join(' ');
  const weekdayName = options.weekday
    ? (options.weekday === 'long' ? WEEKDAYS : SHORT_WEEKDAYS)[weekday]
    : null;
  return [calendar, weekdayName].filter(Boolean).join(', ');
}
