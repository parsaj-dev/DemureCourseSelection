import { describe, it, expect } from 'vitest';
import type { Meeting } from '../domain/types';
import {
  activeFilterCount,
  defaultFilters,
  longestGapMinutes,
  matchesFilters,
  scheduleViolation,
  sectionViolation,
  type ScheduleFilters,
} from './filters';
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

const withFilters = (overrides: Partial<ScheduleFilters>): ScheduleFilters => ({
  ...defaultFilters,
  ...overrides,
});

describe('sectionViolation', () => {
  it('rejects early starts and allows a meeting that starts at the limit', () => {
    const early = entry('A', [meet('Monday', '08:59', '10:00')]).section;
    const allowed = entry('B', [meet('Monday', '09:00', '10:00')]).section;
    const filters = withFilters({ earliestStart: '09:00' });

    expect(sectionViolation(early, filters)).toBe('earliestStart');
    expect(sectionViolation(allowed, filters)).toBeNull();
  });

  it('rejects late endings and allows a meeting that ends at the limit', () => {
    const late = entry('A', [meet('Monday', '16:00', '17:01')]).section;
    const allowed = entry('B', [meet('Monday', '16:00', '17:00')]).section;
    const filters = withFilters({ latestEnd: '17:00' });

    expect(sectionViolation(late, filters)).toBe('latestEnd');
    expect(sectionViolation(allowed, filters)).toBeNull();
  });

  it('checks every meeting for required free days', () => {
    const { section } = entry('A', [
      meet('Monday', '09:00', '10:00'),
      meet('Friday', '09:00', '10:00'),
    ]);

    expect(sectionViolation(section, withFilters({ requiredFreeDays: ['Friday'] }))).toBe(
      'requiredFreeDays',
    );
    expect(sectionViolation(section, withFilters({ requiredFreeDays: ['Tuesday'] }))).toBeNull();
  });

  it('matches avoided instructor names ignoring case and surrounding whitespace', () => {
    const { section } = entry('A', [meet('Monday', '09:00', '10:00')], ' Dr. Smith ');
    const filters = withFilters({ avoidInstructors: ['dr. SMITH'] });

    expect(sectionViolation(section, filters)).toBe('avoidInstructors');
    expect(sectionViolation({ ...section, instructor: 'Dr. Smithson' }, filters)).toBeNull();
    expect(sectionViolation({ ...section, instructor: undefined }, filters)).toBeNull();
  });
});

describe('scheduleViolation', () => {
  it('counts free days from Monday through Friday only', () => {
    const entries = [
      entry('A', [meet('Monday', '09:00', '10:00'), meet('Saturday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '10:00', '11:00'), meet('Sunday', '09:00', '10:00')]),
    ];

    expect(scheduleViolation(entries, withFilters({ minDaysOff: 4 }))).toBeNull();
    expect(scheduleViolation(entries, withFilters({ minDaysOff: 5 }))).toBe('minDaysOff');
  });

  it('rejects a daily gap strictly above the maximum', () => {
    const entries = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '11:30', '12:30')]),
    ];

    expect(scheduleViolation(entries, withFilters({ maxGapHours: 1 }))).toBe('maxGapHours');
    expect(scheduleViolation(entries, withFilters({ maxGapHours: 1.5 }))).toBeNull();
  });
});

describe('matchesFilters', () => {
  it('requires both kinds of limits to pass and accepts mismatched preferences', () => {
    const entries = [
      entry('A', [meet('Monday', '09:00', '10:00')]),
      entry('B', [meet('Monday', '11:00', '12:00')]),
    ];
    const filters = withFilters({
      timeOfDay: 'evening',
      delivery: 'online',
      earliestStart: '09:00',
      maxGapHours: 1,
    });

    expect(matchesFilters(entries, filters)).toBe(true);
    expect(matchesFilters(entries, { ...filters, earliestStart: '10:00' })).toBe(false);
    expect(matchesFilters(entries, { ...filters, maxGapHours: 0 })).toBe(false);
  });
});

describe('activeFilterCount', () => {
  it('counts each changed preference or limit once', () => {
    expect(activeFilterCount(defaultFilters)).toBe(0);

    const overrides: Partial<ScheduleFilters> = {
      timeOfDay: 'afternoon',
      delivery: 'online',
      spacing: 'breaks',
      earliestStart: '08:00',
      latestEnd: '17:00',
      maxGapHours: 0,
      minDaysOff: 2,
      requiredFreeDays: ['Monday', 'Friday'],
      avoidInstructors: ['Smith', 'Jones'],
    };
    for (const filter of Object.entries(overrides)) {
      expect(activeFilterCount(withFilters(Object.fromEntries([filter])))).toBe(1);
    }
    expect(activeFilterCount(withFilters(overrides))).toBe(9);
  });
});

describe('longestGapMinutes', () => {
  it('finds the largest same-day gap across an unsorted schedule', () => {
    const entries = [
      entry('A', [meet('Monday', '14:00', '15:00'), meet('Tuesday', '11:00', '12:00')]),
      entry('B', [meet('Monday', '09:00', '10:00'), meet('Tuesday', '09:00', '10:00')]),
      entry('C', [meet('Monday', '11:00', '12:00')]),
    ];

    expect(longestGapMinutes(entries)).toBe(120);
  });

  it('returns zero for empty, separate-day, and back-to-back meetings', () => {
    expect(longestGapMinutes([])).toBe(0);
    expect(
      longestGapMinutes([
        entry('A', [meet('Monday', '08:00', '09:00'), meet('Friday', '18:00', '19:00')]),
        entry('B', [meet('Monday', '09:00', '10:00')]),
      ]),
    ).toBe(0);
  });
});
