import { describe, expect, it } from 'vitest';
import type { Meeting } from '../domain/types';
import { generateSchedules } from './engine';
import { explainEmpty, explainScore, explainUnplaceable } from './explain';
import { defaultFilters } from './filters';
import { scoreSchedule } from './scoring';
import type { ScheduleEntry } from './types';

const meet = (
  day: Meeting['day'],
  start: string,
  end: string,
  delivery: Meeting['delivery'] = 'In-person',
): Meeting => ({ day, start, end, delivery });

const entry = (id: string, meetings: Meeting[]): ScheduleEntry => ({
  course: { id, code: id, name: id },
  section: { id, meetings },
});

describe('explainScore', () => {
  const entries = [
    entry('A', [meet('Monday', '09:00', '10:00'), meet('Wednesday', '09:00', '10:00', 'Online')]),
    entry('B', [meet('Monday', '11:30', '12:30')]),
  ];

  it('only lists the criteria that counted, and their weights add up to 100', () => {
    const rows = explainScore(
      entries,
      scoreSchedule(entries, defaultFilters).breakdown,
      defaultFilters,
    );
    expect(rows.map((row) => row.criterion)).toEqual(['days', 'spacing']);
    expect(rows.reduce((sum, row) => sum + row.weight, 0)).toBe(100);
    expect(rows[0].detail).toBe('2 of 7 (Mon, Wed)');
    expect(rows[1].detail).toBe('1h 30m a week, longest 1h 30m');
  });

  it('adds a row for each stated preference', () => {
    const filters = { ...defaultFilters, timeOfDay: 'morning', delivery: 'online' } as const;
    const rows = explainScore(entries, scoreSchedule(entries, filters).breakdown, filters);
    const byKey = Object.fromEntries(rows.map((row) => [row.criterion, row.detail]));
    expect(byKey.timeOfDay).toBe('3 of 3 meetings start before noon');
    expect(byKey.delivery).toBe('1 of 3 meetings online');
  });
});

describe('explaining missing courses', () => {
  const courses = [
    {
      id: 'A',
      code: 'A 100',
      name: 'Alpha',
      sections: [
        { id: 'A1', meetings: [meet('Monday', '08:00', '09:00')] },
        { id: 'A2', meetings: [meet('Tuesday', '08:30', '09:30')] },
      ],
    },
    {
      id: 'B',
      code: 'B 100',
      name: 'Beta',
      sections: [{ id: 'B1', meetings: [meet('Monday', '13:00', '14:00')] }],
    },
  ];
  const ids = new Set(['A', 'B']);

  it('names the limit that removed every section of a course', () => {
    const filters = { ...defaultFilters, earliestStart: '10:00' };
    const result = generateSchedules(courses, ids, filters);
    expect(result.schedules[0].entries.map((e) => e.course.id)).toEqual(['B']);
    expect(explainUnplaceable(result.unplaceable[0], filters)).toBe(
      'cannot fit: all 2 of its sections start before 10:00 AM.',
    );
  });

  it('says when a pinned section is the problem', () => {
    const filters = { ...defaultFilters, requiredFreeDays: ['Monday' as const] };
    const result = generateSchedules(courses, new Set(['A']), filters, { locks: { A: 'A1' } });
    expect(explainUnplaceable(result.unplaceable[0], filters)).toMatch(
      /^is pinned to a section that meets on a day you keep free/,
    );
  });

  it('explains an empty result by its cause', () => {
    const everything = { ...defaultFilters, latestEnd: '07:00' };
    expect(explainEmpty(generateSchedules(courses, ids, everything), everything)).toBe(
      'Every course you picked is ruled out by a limit.',
    );
    const daysOff = { ...defaultFilters, minDaysOff: 5 };
    expect(explainEmpty(generateSchedules(courses, ids, daysOff), daysOff)).toBe(
      'There are conflict-free combinations, but none leaves 5 weekdays free.',
    );
  });
});
