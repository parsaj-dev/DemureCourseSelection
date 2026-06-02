import { describe, it, expect } from 'vitest';
import { formatTime12h, isValidTime, minutesToTime, rangesOverlap, timeToMinutes } from './time';

describe('time helpers', () => {
  it('validates 24-hour HH:MM strings', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('9:00')).toBe(false);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('12:60')).toBe(false);
  });

  it('round-trips between minutes and time', () => {
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('13:30')).toBe(810);
    expect(minutesToTime(810)).toBe('13:30');
    expect(minutesToTime(0)).toBe('00:00');
  });

  it('treats touching ranges as non-overlapping', () => {
    expect(rangesOverlap(540, 600, 600, 660)).toBe(false);
    expect(rangesOverlap(540, 601, 600, 660)).toBe(true);
    expect(rangesOverlap(600, 660, 540, 600)).toBe(false);
  });

  it('formats a 12-hour label with period', () => {
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('09:05')).toBe('9:05 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('13:30')).toBe('1:30 PM');
  });
});
