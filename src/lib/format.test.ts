import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  formatHour,
  formatTimeRangeShort,
  plural,
  summarizeMeetings,
} from './format';

describe('format helpers', () => {
  it('formats durations', () => {
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(120)).toBe('2h');
    expect(formatDuration(90)).toBe('1h 30m');
  });

  it('drops the minutes from on-the-hour times', () => {
    expect(formatHour('09:00')).toBe('9 AM');
    expect(formatHour('17:30')).toBe('5:30 PM');
  });

  it('shortens a range and only repeats the period when it changes', () => {
    expect(formatTimeRangeShort('14:00', '16:00')).toBe('2-4 PM');
    expect(formatTimeRangeShort('16:00', '17:30')).toBe('4-5:30 PM');
    expect(formatTimeRangeShort('10:00', '12:00')).toBe('10 AM-12 PM');
  });

  it('pluralizes', () => {
    expect(plural(1, 'day')).toBe('1 day');
    expect(plural(3, 'day')).toBe('3 days');
  });

  it('groups meetings that share a time and delivery', () => {
    expect(
      summarizeMeetings([
        { day: 'Monday', start: '08:00', end: '09:30', delivery: 'In-person' },
        { day: 'Wednesday', start: '08:00', end: '09:30', delivery: 'In-person' },
        { day: 'Friday', start: '13:00', end: '14:30', delivery: 'Online' },
      ]),
    ).toEqual(['Mon, Wed 8:00 AM to 9:30 AM', 'Fri 1:00 PM to 2:30 PM, online']);
  });
});
