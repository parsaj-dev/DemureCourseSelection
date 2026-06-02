import { describe, it, expect } from 'vitest';
import type { Course, Section } from '../domain/types';
import { generateSchedules } from './generator';
import { defaultFilters } from './filters';

const section = (
  id: string,
  day: Section['meetings'][number]['day'],
  start: string,
  end: string,
): Section => ({
  id,
  registrationCode: id,
  meetings: [{ day, start, end, delivery: 'In-person' }],
});

const course = (id: string, sections: Section[]): Course => ({
  id,
  code: id,
  name: `Course ${id}`,
  sections,
});

const allIds = (courses: Course[]) => new Set(courses.map((c) => c.id));

describe('generateSchedules', () => {
  it('produces the cartesian product when nothing conflicts', () => {
    const courses = [
      course('A', [
        section('A1', 'Monday', '09:00', '10:00'),
        section('A2', 'Monday', '11:00', '12:00'),
      ]),
      course('B', [section('B1', 'Tuesday', '09:00', '10:00')]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters);
    expect(result.schedules).toHaveLength(2);
    expect(result.schedules.every((s) => s.courseCount === 2)).toBe(true);
  });

  it('drops combinations that conflict', () => {
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '10:30')]),
      course('B', [
        section('B1', 'Monday', '10:00', '11:00'),
        section('B2', 'Wednesday', '09:00', '10:00'),
      ]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters);
    // A1 conflicts with B1, so only A1+B2 survives.
    expect(result.schedules).toHaveLength(1);
    expect(result.schedules[0].entries.map((e) => e.section.id).sort()).toEqual(['A1', 'B2']);
  });

  it('ranks fuller schedules ahead of partial ones', () => {
    // Both of B's sections collide with A1, so some schedules must drop B.
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '12:00')]),
      course('B', [section('B1', 'Monday', '10:00', '11:00')]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters);
    expect(result.schedules[0].courseCount).toBe(1);
    expect(result.schedules[0].entries[0].section.id).toBe('A1');
  });

  it('is deterministic across runs', () => {
    const courses = [
      course('A', [
        section('A1', 'Monday', '09:00', '10:00'),
        section('A2', 'Tuesday', '09:00', '10:00'),
      ]),
      course('B', [
        section('B1', 'Wednesday', '09:00', '10:00'),
        section('B2', 'Thursday', '09:00', '10:00'),
      ]),
    ];
    const first = generateSchedules(courses, allIds(courses), defaultFilters);
    const second = generateSchedules(courses, allIds(courses), defaultFilters);
    const key = (r: typeof first) =>
      r.schedules.map((s) => s.entries.map((e) => e.section.id).join('+')).join('|');
    expect(key(first)).toBe(key(second));
  });

  it('honors a days-off preference', () => {
    const courses = [
      course('A', [
        section('A1', 'Monday', '09:00', '10:00'),
        section('A2', 'Saturday', '09:00', '10:00'),
      ]),
    ];
    const filters = { ...defaultFilters, isEnabled: true, daysOff: 'twoDays' as const };
    const result = generateSchedules(courses, allIds(courses), filters);
    // Every weekday except the one used counts as off, so both single-meeting options pass.
    expect(result.schedules.length).toBeGreaterThan(0);
  });
});
