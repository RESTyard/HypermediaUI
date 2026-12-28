import {MAT_NATIVE_DATE_FORMATS, NativeDateAdapter} from '@angular/material/core';
import {Injectable} from '@angular/core';

const localDateFormat = {
  year: 'numeric', month: 'numeric', day: 'numeric', calendar: 'gregory', numberingSystem: 'latn',
} as const;
const isoDate = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/;

export const actionDateFormats = {
  ...MAT_NATIVE_DATE_FORMATS,
  display: {...MAT_NATIVE_DATE_FORMATS.display, dateInput: localDateFormat},
};

@Injectable()
export class ActionDateAdapter extends NativeDateAdapter {
  override parse(value: unknown): Date | null {
    if (typeof value !== 'string') {
      return super.parse(value, null);
    }
    const text = value.trim().replace(/[\u200e\u200f\u061c]/g, '');
    if (!text) {
      return null;
    }
    // Let the user finish typing before interpreting the text as a date.
    if (text.match(/\d+/g)?.length !== 3) {
      return this.invalid();
    }
    const parts = new Intl.DateTimeFormat(this.locale, localDateFormat).formatToParts(new Date(2000, 0, 2));
    const localDate = new RegExp('^' + parts.map(({type, value}) => {
      if (type === 'year') {
        return '(?<year>\\d{4})';
      }
      if (type === 'month' || type === 'day') {
        return `(?<${type}>\\d{1,2})`;
      }
      return value.replace(/[\u200e\u200f\u061c]/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('') + '$');
    const match = isoDate.exec(text) ?? localDate.exec(text);
    return match ? this.toCalendarDate(match) : this.invalid();
  }

  override deserialize(value: unknown): Date | null {
    // A JSON Schema date is a calendar day; reading it as UTC can shift it by one day.
    const match = typeof value === 'string' ? isoDate.exec(value) : null;
    return match ? this.toCalendarDate(match) : super.deserialize(value);
  }

  private toCalendarDate(match: RegExpExecArray): Date {
    const {year, month, day} = match.groups!;
    const date = new Date(0);
    date.setHours(0, 0, 0, 0);
    date.setFullYear(Number(year), Number(month) - 1, Number(day));
    return date.getFullYear() === Number(year) && date.getMonth() + 1 === Number(month) && date.getDate() === Number(day)
      ? date
      : this.invalid();
  }
}
