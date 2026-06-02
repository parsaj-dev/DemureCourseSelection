import { describe, it, expect } from 'vitest';
import { meetingsConflict, sectionsConflict } from './conflicts';
import type { Meeting, Section } from './types';

const m = (day: Meeting['day'], start: string, end: string): Meeting => ({
  day,
  start,
  end,
  delivery: 'In-person',
});

describe('meetingsConflict', () => {
  it('flags overlapping meetings on the same day', () => {
    expect(meetingsConflict(m('Monday', '09:00', '10:30'), m('Monday', '10:00', '11:00'))).toBe(
      true,
    );
  });

  it('ignores meetings on different days', () => {
    expect(meetingsConflict(m('Monday', '09:00', '10:30'), m('Tuesday', '09:00', '10:30'))).toBe(
      false,
    );
  });

  it('allows back-to-back meetings', () => {
    expect(meetingsConflict(m('Monday', '09:00', '10:00'), m('Monday', '10:00', '11:00'))).toBe(
      false,
    );
  });
});

describe('sectionsConflict', () => {
  const section = (id: string, meetings: Meeting[]): Section => ({ id, meetings });

  it('detects a conflict in any meeting pair', () => {
    const a = section('a', [m('Monday', '09:00', '10:00'), m('Wednesday', '09:00', '10:00')]);
    const b = section('b', [m('Friday', '09:00', '10:00'), m('Wednesday', '09:30', '10:30')]);
    expect(sectionsConflict(a, b)).toBe(true);
  });

  it('returns false when no meetings overlap', () => {
    const a = section('a', [m('Monday', '09:00', '10:00')]);
    const b = section('b', [m('Monday', '10:00', '11:00'), m('Tuesday', '09:00', '10:00')]);
    expect(sectionsConflict(a, b)).toBe(false);
  });

  it('treats sections with no meetings as non-conflicting', () => {
    expect(sectionsConflict(section('a', []), section('b', [m('Monday', '09:00', '10:00')]))).toBe(
      false,
    );
  });
});
