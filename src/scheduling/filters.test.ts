import { describe, it, expect } from 'vitest';
import { defaultFilters, matchesFilters, type ScheduleFilters } from './filters';
import type { Meeting } from '../domain/types';
import type { ScheduleEntry } from './types';

const meet = (day: Meeting['day'], start: string, end: string): Meeting => ({
  day,
  start,
  end,
  delivery: 'In-person',
});

const entry = (id: string, meetings: Meeting[], instructor?: string): ScheduleEntry => ({
  course: { id, code: id, name: id },
  section: { id, meetings, instructor },
});

const enabled = (overrides: Partial<ScheduleFilters>): ScheduleFilters => ({
  ...defaultFilters,
  isEnabled: true,
  ...overrides,
});

describe('matchesFilters hard constraints', () => {
  it('passes everything when filters are disabled', () => {
    const entries = [entry('A', [meet('Monday', '07:00', '08:00')])];
    expect(matchesFilters(entries, { ...defaultFilters, earliestStart: '09:00' })).toBe(true);
  });

  it('enforces an earliest start time', () => {
    const early = [entry('A', [meet('Monday', '08:00', '09:00')])];
    const late = [entry('A', [meet('Monday', '09:00', '10:00')])];
    const filters = enabled({ earliestStart: '09:00' });
    expect(matchesFilters(early, filters)).toBe(false);
    expect(matchesFilters(late, filters)).toBe(true);
  });

  it('enforces a latest end time', () => {
    const filters = enabled({ latestEnd: '17:00' });
    expect(matchesFilters([entry('A', [meet('Monday', '16:00', '17:30')])], filters)).toBe(false);
    expect(matchesFilters([entry('A', [meet('Monday', '16:00', '17:00')])], filters)).toBe(true);
  });

  it('rejects schedules with a gap larger than the max', () => {
    const entries = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '13:00', '14:00')]),
    ];
    expect(matchesFilters(entries, enabled({ maxGapHours: 2 }))).toBe(false);
    expect(matchesFilters(entries, enabled({ maxGapHours: 3 }))).toBe(true);
  });

  it('requires the chosen days to be free', () => {
    const entries = [entry('A', [meet('Friday', '09:00', '10:00')])];
    expect(matchesFilters(entries, enabled({ requiredFreeDays: ['Friday'] }))).toBe(false);
    expect(matchesFilters(entries, enabled({ requiredFreeDays: ['Monday'] }))).toBe(true);
  });

  it('avoids sections taught by named instructors (case insensitive)', () => {
    const entries = [entry('A', [meet('Monday', '09:00', '10:00')], 'Dr. Smith')];
    expect(matchesFilters(entries, enabled({ avoidInstructors: ['dr. smith'] }))).toBe(false);
    expect(matchesFilters(entries, enabled({ avoidInstructors: ['Dr. Jones'] }))).toBe(true);
  });
});
