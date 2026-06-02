import { describe, it, expect } from 'vitest';
import { DayIntervalSet, hasOverlap } from './intervals';
import { sectionsConflict } from './conflicts';
import type { Meeting, Section } from './types';

const m = (day: Meeting['day'], start: string, end: string): Meeting => ({
  day,
  start,
  end,
  delivery: 'In-person',
});

describe('hasOverlap', () => {
  it('detects a same-day overlap', () => {
    expect(hasOverlap([m('Monday', '09:00', '10:30'), m('Monday', '10:00', '11:00')])).toBe(true);
  });

  it('ignores back-to-back and different-day meetings', () => {
    expect(
      hasOverlap([
        m('Monday', '09:00', '10:00'),
        m('Monday', '10:00', '11:00'),
        m('Tuesday', '09:30', '10:30'),
      ]),
    ).toBe(false);
  });
});

describe('DayIntervalSet', () => {
  const section = (id: string, meetings: Meeting[]): Section => ({ id, meetings });

  it('reports conflicts against booked intervals and clears them on remove', () => {
    const set = new DayIntervalSet();
    set.add(section('a', [m('Monday', '09:00', '10:30')]));

    expect(set.conflicts(section('b', [m('Monday', '10:00', '11:00')]))).toBe(true);
    expect(set.conflicts(section('c', [m('Monday', '10:30', '11:30')]))).toBe(false);

    set.remove(section('a', [m('Monday', '09:00', '10:30')]));
    expect(set.conflicts(section('b', [m('Monday', '10:00', '11:00')]))).toBe(false);
  });

  it('finds an overlap even when the candidate spans several booked intervals', () => {
    const set = new DayIntervalSet();
    set.add(section('a', [m('Monday', '09:00', '10:00')]));
    set.add(section('b', [m('Monday', '11:00', '12:00')]));
    expect(set.conflicts(section('c', [m('Monday', '08:00', '13:00')]))).toBe(true);
  });

  it('matches a brute-force oracle on random interval sets', () => {
    const randomSection = (id: number): Section => {
      const start = 8 * 60 + Math.floor(Math.random() * 600);
      const end = start + 30 + Math.floor(Math.random() * 120);
      return {
        id: String(id),
        meetings: [
          {
            day: 'Monday',
            start: `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`,
            end: `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`,
            delivery: 'In-person',
          },
        ],
      };
    };

    for (let trial = 0; trial < 200; trial++) {
      const booked: Section[] = [];
      const set = new DayIntervalSet();
      // Build a non-overlapping booked set incrementally, the way the engine does.
      for (let i = 0; i < 6; i++) {
        const candidate = randomSection(i);
        const oracle = booked.some((s) => sectionsConflict(s, candidate));
        expect(set.conflicts(candidate)).toBe(oracle);
        if (!oracle) {
          booked.push(candidate);
          set.add(candidate);
        }
      }
    }
  });
});
