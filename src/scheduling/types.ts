import type { Course, Section } from '../domain/types';
import type { ScoreBreakdown } from './scoring';

// A schedule pairs each chosen section with the course it satisfies, so the UI can label
// and color it without carrying the full Course around.
export interface CourseRef {
  id: string;
  code: string;
  name: string;
}

export interface ScheduleEntry {
  course: CourseRef;
  section: Section;
}

export interface Schedule {
  entries: ScheduleEntry[];
  courseCount: number;
}

// A schedule the engine has graded and ranked.
export interface ScoredSchedule extends Schedule {
  score: number;
  breakdown: ScoreBreakdown;
}

export interface GenerateResult {
  schedules: ScoredSchedule[];
  stats: {
    // How many complete schedules were evaluated (excludes branches cut by pruning).
    evaluated: number;
    // How many are returned (capped at the engine's topK).
    returned: number;
    courseIds: string[];
  };
}

export function toCourseRef(course: Course): CourseRef {
  return { id: course.id, code: course.code, name: course.name };
}

// Stable identity for a schedule, independent of entry order. Used to break ranking ties
// deterministically and to dedupe saved favorites.
export function scheduleSignature(schedule: Schedule): string {
  return schedule.entries
    .map((entry) => entry.section.id)
    .sort()
    .join('-');
}
