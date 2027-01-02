import { useFormatter, useLocale } from 'next-intl';
import { writeSinhalaDate, type DateOptions } from './write-date';

/** Writes a date in the language of the page. Use it instead of `format.dateTime`. */
export function useDateFormat(): (value: string | Date, options: DateOptions) => string {
  const format = useFormatter();
  const sinhala = useLocale() === 'si';
  return (value, options) => {
    const date = new Date(value);
    return sinhala ? writeSinhalaDate(date, options) : format.dateTime(date, options);
  };
}
