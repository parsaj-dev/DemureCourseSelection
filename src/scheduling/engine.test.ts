import { describe, it, expect } from 'vitest';
import type { Course, Section } from '../domain/types';
import { sectionsConflict } from '../domain/conflicts';
import { generateSchedules } from './engine';
import { defaultFilters } from './filters';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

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

const signature = (sectionsIds: string[]) => [...sectionsIds].sort().join('-');

// Reference enumerator with the same skip semantics as the engine, used as a correctness
// oracle for the set of valid schedules.
function naiveSchedules(courses: Course[]): string[] {
  const results: string[] = [];
  const chosen: Section[] = [];

  const recurse = (index: number) => {
    if (index === courses.length) {
      results.push(signature(chosen.map((s) => s.id)));
      return;
    }
    let placed = false;
    for (const s of courses[index].sections) {
      if (chosen.some((c) => sectionsConflict(c, s))) continue;
      placed = true;
      chosen.push(s);
      recurse(index + 1);
      chosen.pop();
    }
    if (!placed) recurse(index + 1);
  };

  recurse(0);
  return results;
}

describe('generateSchedules', () => {
  it('returns exactly the valid conflict-free schedules (matches the oracle)', () => {
    const courses = [
      course('A', [
        section('A1', 'Monday', '09:00', '10:30'),
        section('A2', 'Tuesday', '09:00', '10:00'),
      ]),
      course('B', [
        section('B1', 'Monday', '10:00', '11:00'),
        section('B2', 'Wednesday', '09:00', '10:00'),
      ]),
      course('C', [
        section('C1', 'Tuesday', '09:30', '10:30'),
        section('C2', 'Friday', '09:00', '10:00'),
      ]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters, { topK: 1000 });
    const engineSigs = result.schedules
      .map((s) => signature(s.entries.map((e) => e.section.id)))
      .sort();
    expect(engineSigs).toEqual([...new Set(naiveSchedules(courses))].sort());
  });

  it('ranks results best-first by score', () => {
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '10:00')]),
      course('B', [
        section('B1', 'Monday', '10:00', '11:00'),
        section('B2', 'Monday', '15:00', '16:00'),
      ]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters);
    const scores = result.schedules.map((s) => s.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    // The compact pairing (back-to-back) should win.
    expect(result.schedules[0].entries.map((e) => e.section.id).sort()).toEqual(['A1', 'B1']);
  });

  it('puts fuller schedules ahead of partial ones', () => {
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '12:00')]),
      course('B', [section('B1', 'Monday', '10:00', '11:00')]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters);
    expect(result.schedules[0].courseCount).toBe(1);
  });

  it('bounded topK matches the top of an unbounded run (pruning is sound)', () => {
    const courses = DAYS.map((day, i) =>
      course(`C${i}`, [
        section(`C${i}a`, day, '09:00', '10:00'),
        section(`C${i}b`, day, '11:00', '12:00'),
        section(`C${i}c`, day, '13:00', '14:00'),
      ]),
    );
    const full = generateSchedules(courses, allIds(courses), defaultFilters, { topK: 100000 });
    const bounded = generateSchedules(courses, allIds(courses), defaultFilters, { topK: 10 });
    const topOfFull = full.schedules.slice(0, 10).map((s) => s.score);
    expect(bounded.schedules.map((s) => s.score)).toEqual(topOfFull);
  });

  it('only uses the locked section for a pinned course', () => {
    const courses = [
      course('A', [
        section('A1', 'Monday', '09:00', '10:00'),
        section('A2', 'Tuesday', '09:00', '10:00'),
      ]),
      course('B', [section('B1', 'Wednesday', '09:00', '10:00')]),
    ];
    const result = generateSchedules(courses, allIds(courses), defaultFilters, {
      locks: { A: 'A2' },
    });
    expect(result.schedules.length).toBeGreaterThan(0);
    for (const schedule of result.schedules) {
      const a = schedule.entries.find((e) => e.course.id === 'A');
      if (a) expect(a.section.id).toBe('A2');
    }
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
    const key = (r: ReturnType<typeof generateSchedules>) =>
      r.schedules.map((s) => s.entries.map((e) => e.section.id).join('+')).join('|');
    expect(key(generateSchedules(courses, allIds(courses), defaultFilters))).toBe(
      key(generateSchedules(courses, allIds(courses), defaultFilters)),
    );
  });

  it('handles a large search space quickly and stays within topK', () => {
    // Six courses, five non-conflicting sections each: 5^6 = 15625 complete schedules.
    const courses = Array.from({ length: 6 }, (_, ci) =>
      course(
        `C${ci}`,
        Array.from({ length: 5 }, (_, si) => {
          const startHour = 8 + si * 2;
          const start = `${String(startHour).padStart(2, '0')}:00`;
          const end = `${String(startHour + 1).padStart(2, '0')}:00`;
          return section(`C${ci}s${si}`, DAYS[ci % DAYS.length], start, end);
        }),
      ),
    );
    const started = performance.now();
    const result = generateSchedules(courses, allIds(courses), defaultFilters, { topK: 50 });
    const elapsed = performance.now() - started;
    expect(result.schedules.length).toBe(50);
    expect(elapsed).toBeLessThan(1500);
  });
});
