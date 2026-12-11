import { describe, it, expect } from 'vitest';
import { sectionsConflict } from '../domain/conflicts';
import { minutesToTime } from '../domain/time';
import { WEEKDAYS, type Course, type Meeting, type Section } from '../domain/types';
import { generateSchedules } from './engine';
import { defaultFilters, matchesFilters, type ScheduleFilters } from './filters';
import { scheduleSignature, toCourseRef, type ScheduleEntry } from './types';

const section = (
  id: string,
  day: Meeting['day'],
  start: string,
  end: string,
  delivery: Meeting['delivery'] = 'In-person',
): Section => ({
  id,
  registrationCode: id,
  meetings: [{ day, start, end, delivery }],
});

const course = (id: string, sections: Section[]): Course => ({
  id,
  code: id,
  name: `Course ${id}`,
  sections,
});

const allIds = (courses: Course[]) => new Set(courses.map((c) => c.id));

const signatures = (result: ReturnType<typeof generateSchedules>) =>
  result.schedules.map(scheduleSignature);

const seededRandom = (seed: number) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

function seededCourses(seed: number, courseCount: number, sectionsPerCourse: number) {
  const random = seededRandom(seed);
  return Array.from({ length: courseCount }, (_, ci) =>
    course(
      `C${ci}`,
      Array.from({ length: sectionsPerCourse }, (_, si) => {
        const day = WEEKDAYS[Math.floor(random() * WEEKDAYS.length)];
        const start = 8 * 60 + Math.floor(random() * 8) * 45;
        const delivery = random() < 0.5 ? 'Online' : 'In-person';
        return section(
          `C${ci}S${si}`,
          day,
          minutesToTime(start),
          minutesToTime(start + 75),
          delivery,
        );
      }),
    ),
  );
}

function bruteForce(courses: Course[], requested: Set<string>, filters: ScheduleFilters) {
  const selected = courses.filter((item) => requested.has(item.id));
  const entries: ScheduleEntry[] = [];
  const best = new Set<string>();
  let maxCourses = 0;

  function visit(index: number) {
    if (index === selected.length) {
      if (entries.length === 0 || entries.length < maxCourses) return;
      const conflicting = entries.some((a, i) =>
        entries.slice(i + 1).some((b) => sectionsConflict(a.section, b.section)),
      );
      if (conflicting || !matchesFilters(entries, filters)) return;

      if (entries.length > maxCourses) {
        maxCourses = entries.length;
        best.clear();
      }
      best.add(scheduleSignature({ entries, courseCount: entries.length }));
      return;
    }

    const item = selected[index];
    visit(index + 1);
    for (const offering of item.sections) {
      entries.push({ course: toCourseRef(item), section: offering });
      visit(index + 1);
      entries.pop();
    }
  }

  visit(0);
  return best;
}

const branchingCourses = [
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

const clashingCourses = [
  course('A', [section('A1', 'Monday', '09:30', '10:30')]),
  course('B', [section('B1', 'Monday', '09:00', '10:00')]),
  course('C', [section('C1', 'Monday', '10:00', '11:00')]),
];

const oracleCases = [
  {
    name: 'hand-made alternatives and section limits',
    courses: branchingCourses,
    requested: allIds(branchingCourses),
    filters: { ...defaultFilters, requiredFreeDays: ['Wednesday'] } satisfies ScheduleFilters,
  },
  {
    name: 'hand-made course omissions',
    courses: clashingCourses,
    requested: allIds(clashingCourses),
    filters: defaultFilters,
  },
  ...[1, 7, 23, 104].map((seed) => {
    const courses = seededCourses(seed, 5, 3);
    return {
      name: `seed ${seed}`,
      courses,
      requested: allIds(courses.slice(0, 4)),
      filters: { ...defaultFilters, minDaysOff: 2, maxGapHours: 3 },
    };
  }),
];

describe('generateSchedules', () => {
  it.each(oracleCases)(
    'matches the brute-force oracle for $name',
    ({ courses, requested, filters }) => {
      const result = generateSchedules(courses, requested, filters, { topK: 1000 });
      const expected = bruteForce(courses, requested, filters);

      expect(result.stats.truncated).toBe(false);
      expect(new Set(signatures(result))).toEqual(expected);
      expect(result.schedules).toHaveLength(expected.size);
    },
  );

  it('drops A to fit both B and C and diagnoses both clashing pairs', () => {
    const result = generateSchedules(clashingCourses, allIds(clashingCourses), defaultFilters);

    expect(signatures(result)).toEqual(['B1-C1']);
    expect(result.schedules.map((schedule) => schedule.courseCount)).toEqual([2]);
    expect(result.dropped).toBe(1);
    expect(result.alwaysClash.map((pair) => pair.map(({ id }) => id))).toEqual([
      ['A', 'B'],
      ['A', 'C'],
    ]);
  });

  const pruningCases = {
    compact: { ...defaultFilters, timeOfDay: 'morning', delivery: 'online' },
    breaks: { ...defaultFilters, spacing: 'breaks', timeOfDay: 'afternoon', delivery: 'inPerson' },
    'weekdays off': { ...defaultFilters, minDaysOff: 2, timeOfDay: 'morning', delivery: 'online' },
  } satisfies Record<string, ScheduleFilters>;

  it.each(Object.entries(pruningCases))(
    'keeps identical top schedules with pruning for %s',
    (_, filters) => {
      const courses = seededCourses(124, 6, 5);
      const selected = allIds(courses);
      const topK = 10;
      const pruned = generateSchedules(courses, selected, filters, { topK });
      const unpruned = generateSchedules(courses, selected, filters, { topK, noPruning: true });

      expect(pruned.schedules).toHaveLength(topK);
      expect(pruned.schedules).toEqual(unpruned.schedules);
      expect(signatures(pruned)).toEqual(signatures(unpruned));
      expect(pruned.stats.truncated).toBe(false);
      expect(unpruned.stats.truncated).toBe(false);
      expect(unpruned.stats.pruned).toBe(0);
      expect(pruned.stats.pruned).toBeGreaterThan(0);
      expect(pruned.stats.nodes).toBeLessThan(unpruned.stats.nodes);
    },
  );

  it('ranks best first and breaks ties deterministically when section order changes', () => {
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '10:00')]),
      course('B', [
        section('B3', 'Monday', '10:00', '11:00'),
        section('B2', 'Monday', '15:00', '16:00'),
        section('B1', 'Monday', '10:00', '11:00'),
      ]),
    ];
    const selected = allIds(courses);
    const options = { topK: 2 };
    const first = generateSchedules(courses, selected, defaultFilters, options);
    const shuffled = courses.map((item) => ({ ...item, sections: [...item.sections].reverse() }));
    const all = generateSchedules(courses, selected, defaultFilters);

    expect(all.schedules[0].score).toBeGreaterThan(all.schedules[2].score);
    expect(signatures(all)).toEqual(['A1-B1', 'A1-B3', 'A1-B2']);
    expect(signatures(first)).toEqual(['A1-B1', 'A1-B3']);
    expect(generateSchedules(courses, selected, defaultFilters, options)).toEqual(first);
    expect(signatures(generateSchedules(shuffled, selected, defaultFilters, options))).toEqual(
      signatures(first),
    );
  });

  it('reports a course with no allowed section and still schedules the other courses', () => {
    const courses = [
      course('A', [
        section('A1', 'Monday', '08:00', '09:00'),
        section('A2', 'Tuesday', '08:30', '09:30'),
        section('A3', 'Wednesday', '16:30', '17:30'),
      ]),
      course('B', [section('B1', 'Monday', '09:00', '10:00')]),
      course('C', [section('C1', 'Tuesday', '16:00', '17:00')]),
    ];
    const filters = { ...defaultFilters, earliestStart: '09:00', latestEnd: '17:00' };
    const result = generateSchedules(courses, allIds(courses), filters);

    expect(signatures(result)).toEqual(['B1-C1']);
    expect(result.dropped).toBe(0);
    expect(result.unplaceable).toEqual([
      {
        course: toCourseRef(courses[0]),
        removedBy: { earliestStart: 2, latestEnd: 1 },
        sectionCount: 3,
        pinned: false,
      },
    ]);
  });

  it('uses the pinned section in every result', () => {
    const result = generateSchedules(branchingCourses, allIds(branchingCourses), defaultFilters, {
      locks: { A: 'A2' },
    });

    expect([...signatures(result)].sort()).toEqual(['A2-B1-C2', 'A2-B2-C2']);
    expect(result.stats.combinations).toBe(1 * 2 * 2);
  });

  it('ignores a pin for a missing section', () => {
    const selected = allIds(branchingCourses);
    expect(
      generateSchedules(branchingCourses, selected, defaultFilters, { locks: { A: 'missing' } }),
    ).toEqual(generateSchedules(branchingCourses, selected, defaultFilters));
  });

  it('reports the course as pinned and unplaceable when the pin violates a limit', () => {
    const filters = { ...defaultFilters, requiredFreeDays: ['Monday'] } satisfies ScheduleFilters;
    const result = generateSchedules(branchingCourses, allIds(branchingCourses), filters, {
      locks: { A: 'A1' },
    });

    expect(signatures(result).sort()).toEqual(['B2-C1', 'B2-C2']);
    expect(result.unplaceable).toEqual([
      {
        course: toCourseRef(branchingCourses[0]),
        removedBy: { requiredFreeDays: 1 },
        sectionCount: 2,
        pinned: true,
      },
    ]);
  });

  it('counts complete schedules rejected by the max-gap limit', () => {
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '10:00')]),
      course('B', [
        section('B1', 'Monday', '11:00', '12:00'),
        section('B2', 'Monday', '13:00', '14:00'),
      ]),
    ];
    const result = generateSchedules(courses, allIds(courses), {
      ...defaultFilters,
      maxGapHours: 1,
    });

    expect(signatures(result)).toEqual(['A1-B1']);
    expect(result.stats.rejected).toEqual({ maxGapHours: 1, minDaysOff: 0 });
  });

  it('enforces minDaysOff without counting weekend meetings as weekdays', () => {
    const courses = [
      course('A', [section('A1', 'Monday', '09:00', '10:00')]),
      course('B', [
        section('B1', 'Saturday', '09:00', '10:00'),
        section('B2', 'Tuesday', '09:00', '10:00'),
      ]),
    ];
    const result = generateSchedules(courses, allIds(courses), {
      ...defaultFilters,
      minDaysOff: 4,
    });

    expect(signatures(result)).toEqual(['A1-B1']);
  });

  // The early weekday check bypasses consider(), even when the rejected choice is complete.
  it('counts a complete schedule rejected by minDaysOff', () => {
    const courses = [course('A', [section('A1', 'Monday', '09:00', '10:00')])];
    const result = generateSchedules(courses, allIds(courses), {
      ...defaultFilters,
      minDaysOff: 5,
    });

    expect(result.stats.rejected.minDaysOff).toBe(1);
  });

  it('truncates within one visited node of the node budget', () => {
    const maxNodes = 2;
    const result = generateSchedules(branchingCourses, allIds(branchingCourses), defaultFilters, {
      maxNodes,
    });

    expect(result.stats.truncated).toBe(true);
    expect(result.stats.nodes).toBeLessThanOrEqual(maxNodes + 1);
  });

  it('returns no schedules or combinations for an empty selection', () => {
    const result = generateSchedules(branchingCourses, new Set(), defaultFilters);

    expect(result.schedules).toEqual([]);
    expect(result.stats.combinations).toBe(0);
  });

  it('reports the product of the selected courses’ candidate counts after filters', () => {
    const result = generateSchedules(branchingCourses, new Set(['A', 'C']), {
      ...defaultFilters,
      requiredFreeDays: ['Friday'],
    });

    expect(result.stats.combinations).toBe(2 * 1);
  });

  it('handles 15,625 combinations in under 1,500 ms and stays within topK', () => {
    const courses = Array.from({ length: 6 }, (_, ci) =>
      course(
        `C${ci}`,
        Array.from({ length: 5 }, (_, si) => {
          const start = 8 * 60 + ci * 120 + si * 15;
          return section(
            `C${ci}S${si}`,
            WEEKDAYS[ci % WEEKDAYS.length],
            minutesToTime(start),
            minutesToTime(start + 60),
          );
        }),
      ),
    );
    const topK = 50;
    const started = performance.now();
    const result = generateSchedules(courses, allIds(courses), defaultFilters, { topK });
    const elapsed = performance.now() - started;

    expect(result.stats.combinations).toBe(15625);
    expect(result.stats.truncated).toBe(false);
    expect(result.schedules).toHaveLength(topK);
    expect(elapsed).toBeLessThan(1500);
  });
});
