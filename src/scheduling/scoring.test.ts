import { describe, it, expect } from 'vitest';
import { SCORE_WEIGHTS, optimisticBound, scoreSchedule } from './scoring';
import { defaultFilters, type ScheduleFilters } from './filters';
import type { ScheduleEntry } from './types';
import type { Meeting } from '../domain/types';

const entry = (id: string, meetings: Meeting[]): ScheduleEntry => ({
  course: { id, code: id, name: id },
  section: { id, meetings },
});

const meet = (
  day: Meeting['day'],
  start: string,
  end: string,
  delivery: Meeting['delivery'] = 'In-person',
): Meeting => ({
  day,
  start,
  end,
  delivery,
});

describe('scoreSchedule', () => {
  it('rewards higher course coverage above all else', () => {
    const two = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Tuesday', '09:00', '10:00')]),
    ];
    const one = [entry('A', [meet('Monday', '09:00', '10:00')])];
    expect(scoreSchedule(two, 2, defaultFilters).score).toBeGreaterThan(
      scoreSchedule(one, 2, defaultFilters).score,
    );
  });

  it('prefers a compact day over one with a long gap', () => {
    const compact = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '10:00', '11:00')]),
    ];
    const gappy = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '15:00', '16:00')]),
    ];
    expect(scoreSchedule(compact, 2, defaultFilters).score).toBeGreaterThan(
      scoreSchedule(gappy, 2, defaultFilters).score,
    );
  });

  it('inverts the gap reward when the spread preference is set', () => {
    const filters: ScheduleFilters = { ...defaultFilters, isEnabled: true, compactness: 'spread' };
    const compact = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '10:00', '11:00')]),
    ];
    const gappy = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '15:00', '16:00')]),
    ];
    expect(scoreSchedule(gappy, 2, filters).score).toBeGreaterThan(
      scoreSchedule(compact, 2, filters).score,
    );
  });

  it('rewards meetings that fall in the preferred time of day', () => {
    const filters: ScheduleFilters = { ...defaultFilters, isEnabled: true, timeOfDay: 'morning' };
    const morning = [entry('A', [meet('Monday', '09:00', '10:00')])];
    const evening = [entry('A', [meet('Monday', '18:00', '19:00')])];
    expect(scoreSchedule(morning, 1, filters).breakdown.timeOfDay).toBe(1);
    expect(scoreSchedule(evening, 1, filters).breakdown.timeOfDay).toBe(0);
  });
});

describe('optimisticBound', () => {
  it('never underestimates the achievable score', () => {
    const entries = [entry('A', [meet('Monday', '09:00', '10:00')])];
    const actual = scoreSchedule(entries, 3, defaultFilters).score;
    // One course placed, two still to go, out of three.
    const bound = optimisticBound(1, 2, 3);
    expect(bound).toBeGreaterThanOrEqual(actual);
  });

  it('caps out at full coverage plus perfect soft scores', () => {
    const softMax =
      SCORE_WEIGHTS.gaps + SCORE_WEIGHTS.daysOff + SCORE_WEIGHTS.timeOfDay + SCORE_WEIGHTS.delivery;
    expect(optimisticBound(3, 0, 3)).toBeCloseTo(SCORE_WEIGHTS.coverage + softMax);
  });
});
