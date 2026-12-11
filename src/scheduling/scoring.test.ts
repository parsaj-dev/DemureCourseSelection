import { describe, it, expect } from 'vitest';
import { DAYS_OF_WEEK, type Meeting } from '../domain/types';
import { defaultFilters } from './filters';
import { combineScore, daysScore, scheduleFacts, scoreSchedule } from './scoring';
import type { ScheduleEntry } from './types';

const entry = (id: string, meetings: Meeting[]): ScheduleEntry => ({
  course: { id, code: id, name: id },
  section: { id, meetings },
});

const meet = (
  day: Meeting['day'],
  start: string,
  end: string,
  delivery: Meeting['delivery'] = 'In-person',
): Meeting => ({ day, start, end, delivery });

const mondayPair = (secondStart: string, secondEnd: string): ScheduleEntry[] => [
  entry('A', [meet('Monday', '09:00', '10:00')]),
  entry('B', [meet('Monday', secondStart, secondEnd)]),
];

describe('scheduleFacts', () => {
  it('summarizes meetings and counts only same-day pauses of 30 to 120 minutes as breaks', () => {
    const facts = scheduleFacts([
      entry('A', [
        meet('Sunday', '08:00', '09:00'),
        meet('Monday', '14:30', '15:30', 'Online'),
        meet('Monday', '09:00', '10:00'),
      ]),
      entry('B', [
        meet('Monday', '10:30', '11:30'),
        meet('Monday', '11:30', '12:30'),
        meet('Monday', '18:00', '19:00', 'Online'),
      ]),
    ]);

    expect(facts).toEqual({
      days: ['Monday', 'Sunday'],
      daysWithClasses: 2,
      idleMinutes: 300,
      longestGapMinutes: 150,
      earliestStart: '08:00',
      latestEnd: '19:00',
      transitions: 4,
      breaks: 2,
      classMinutes: 360,
      meetings: 6,
      onlineMeetings: 2,
    });
  });

  it('has no times or transitions when there are no meetings', () => {
    expect(scheduleFacts([entry('A', [])])).toEqual({
      days: [],
      daysWithClasses: 0,
      idleMinutes: 0,
      longestGapMinutes: 0,
      earliestStart: null,
      latestEnd: null,
      transitions: 0,
      breaks: 0,
      classMinutes: 0,
      meetings: 0,
      onlineMeetings: 0,
    });
  });
});

describe('daysScore', () => {
  it('ranges from one for a single day to zero across all seven days', () => {
    expect(daysScore(1)).toBe(1);
    expect(daysScore(4)).toBe(0.5);
    expect(daysScore(7)).toBe(0);

    const entries = [
      entry(
        'A',
        DAYS_OF_WEEK.map((day) => meet(day, '09:00', '10:00')),
      ),
    ];
    expect(scoreSchedule(entries, defaultFilters).breakdown.days).toBe(0);
  });
});

describe('scoreSchedule', () => {
  it('excludes both optional criteria from the weighted mean when set to any', () => {
    const { score, breakdown } = scoreSchedule(mondayPair('14:00', '15:00'), defaultFilters);

    expect(breakdown).toEqual({ days: 1, spacing: 0.5, timeOfDay: null, delivery: null });
    expect(score).toBeCloseTo(((35 + 30 * 0.5) / (35 + 30)) * 100);
  });

  it('keeps scores between zero and 100, inclusive', () => {
    expect(scoreSchedule(mondayPair('10:00', '11:00'), defaultFilters).score).toBe(100);

    const entries = [
      entry(
        'A',
        DAYS_OF_WEEK.map((day) => meet(day, '08:00', '09:00')),
      ),
      entry('B', [meet('Monday', '17:00', '18:00')]),
    ];
    const filters = { ...defaultFilters, timeOfDay: 'afternoon', delivery: 'online' } as const;
    expect(scoreSchedule(entries, filters).score).toBe(0);
  });

  it('prefers less idle time with compact spacing', () => {
    const compact = scoreSchedule(mondayPair('10:00', '11:00'), defaultFilters);
    const gappy = scoreSchedule(mondayPair('15:00', '16:00'), defaultFilters);

    expect(compact.breakdown.spacing).toBe(1);
    expect(compact.score).toBeGreaterThan(gappy.score);
  });

  it.each([
    ['10:29', '11:29', 0],
    ['10:30', '11:30', 1],
    ['12:00', '13:00', 1],
    ['12:01', '13:01', 0],
  ])('gives a second meeting at %s to %s a breaks spacing score of %i', (start, end, expected) => {
    const filters = { ...defaultFilters, spacing: 'breaks' } as const;
    const result = scoreSchedule(mondayPair(start, end), filters);

    expect(result.breakdown.spacing).toBe(expected);
    if (expected === 1) {
      expect(result.score).toBeGreaterThan(
        scoreSchedule(mondayPair('10:00', '11:00'), filters).score,
      );
    }
  });

  it('ranks schedules by the fraction of online meetings when requested', () => {
    const online = [entry('A', [meet('Monday', '09:00', '10:00', 'Online')])];
    const inPerson = [entry('A', [meet('Monday', '09:00', '10:00')])];
    const mixed = [...online, entry('B', [meet('Tuesday', '09:00', '10:00')])];
    const filters = { ...defaultFilters, delivery: 'online' } as const;

    expect(scoreSchedule(online, filters).breakdown.delivery).toBe(1);
    expect(scoreSchedule(mixed, filters).breakdown.delivery).toBe(0.5);
    expect(scoreSchedule(inPerson, filters).breakdown.delivery).toBe(0);
    expect(scoreSchedule(online, filters).score).toBeGreaterThan(
      scoreSchedule(inPerson, filters).score,
    );
  });

  it('scores the fraction of meetings starting within the preferred time range', () => {
    const entries = [
      entry('A', [meet('Monday', '11:30', '12:00'), meet('Monday', '12:00', '13:00')]),
    ];
    const filters = { ...defaultFilters, timeOfDay: 'morning' } as const;

    expect(scoreSchedule(entries, filters).breakdown.timeOfDay).toBe(0.5);
  });
});

describe('combineScore', () => {
  it('applies the four weights to their respective grades', () => {
    expect(combineScore({ days: 1, spacing: 0.5, timeOfDay: 0.25, delivery: 0 })).toBeCloseTo(55);
  });

  it('renormalizes the weights when a criterion is absent and counts an active zero', () => {
    expect(combineScore({ days: 1, spacing: 0, timeOfDay: null, delivery: 0 })).toBeCloseTo(
      (35 / 80) * 100,
    );
  });
});
