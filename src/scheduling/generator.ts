import type { Course, Section } from '../domain/types';
import { sectionsConflict } from '../domain/conflicts';
import { matchesFilters, type ScheduleFilters } from './filters';
import { toCourseRef, type GenerateResult, type Schedule, type ScheduleEntry } from './types';

// Backtracking generator: for each selected course, try each of its sections that does not
// conflict with the sections already chosen, recursing course by course. A course with no
// fitting section is skipped so the rest of the schedule can still be built. This is the
// straightforward version; Phase 2 layers scoring and pruning on top.

interface Choice {
  course: Course;
  section: Section;
}

function buildSchedules(
  courses: Course[],
  index: number,
  current: Choice[],
  filters: ScheduleFilters,
  out: Schedule[],
): void {
  if (index === courses.length) {
    const entries: ScheduleEntry[] = current.map((c) => ({
      course: toCourseRef(c.course),
      section: c.section,
    }));
    if (matchesFilters(entries, filters)) {
      out.push({ entries, courseCount: entries.length });
    }
    return;
  }

  const course = courses[index];
  let placedAny = false;

  for (const section of course.sections) {
    const conflicts = current.some((c) => sectionsConflict(c.section, section));
    if (conflicts) continue;
    placedAny = true;
    current.push({ course, section });
    buildSchedules(courses, index + 1, current, filters, out);
    current.pop();
  }

  // No section fit alongside the current choices, so move on without this course.
  if (!placedAny) {
    buildSchedules(courses, index + 1, current, filters, out);
  }
}

export function generateSchedules(
  courses: Course[],
  selectedCourseIds: Set<string>,
  filters: ScheduleFilters,
): GenerateResult {
  const selected = courses.filter(
    (course) => selectedCourseIds.has(course.id) && course.sections.length > 0,
  );

  const schedules: Schedule[] = [];
  buildSchedules(selected, 0, [], filters, schedules);

  // Most complete schedules first; ties broken deterministically by the registration codes
  // of the chosen sections so results are stable across runs (no random shuffles).
  schedules.sort((a, b) => {
    if (b.courseCount !== a.courseCount) return b.courseCount - a.courseCount;
    return scheduleKey(a).localeCompare(scheduleKey(b));
  });

  return {
    schedules,
    stats: { total: schedules.length, courseIds: selected.map((c) => c.id) },
  };
}

function scheduleKey(schedule: Schedule): string {
  return schedule.entries
    .map((entry) => entry.section.id)
    .sort()
    .join('-');
}
