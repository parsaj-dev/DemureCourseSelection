import type { Course, Section } from '../domain/types';
import type { ScheduleLimit, SectionLimit } from './filters';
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

// A schedule the engine has graded and ranked. The score is out of 100.
export interface ScoredSchedule extends Schedule {
  score: number;
  breakdown: ScoreBreakdown;
}

// A requested course that cannot appear in any schedule, and why.
export interface UnplaceableCourse {
  course: CourseRef;
  // How many of its sections each limit removed. Empty when the course has no sections.
  removedBy: Partial<Record<SectionLimit, number>>;
  sectionCount: number;
  // True when the student pinned a section that a limit then removed.
  pinned: boolean;
}

export interface SearchStats {
  // Size of the raw search space: the product of the candidate section counts.
  combinations: number;
  // Nodes of the search tree actually visited.
  nodes: number;
  // Branches abandoned because their best possible score could not reach the top K.
  pruned: number;
  // Complete conflict-free schedules that were scored.
  evaluated: number;
  // How many times each whole-schedule limit ruled something out: a complete schedule for
  // the gap limit, a branch for the weekdays-off limit (it is decided mid-search).
  rejected: Record<ScheduleLimit, number>;
  // True when the node budget ran out, so the ranking may be missing better schedules.
  truncated: boolean;
}

export interface GenerateResult {
  // Best first. Every schedule fits the same number of courses: the most that can fit.
  schedules: ScoredSchedule[];
  // The courses the student asked for, in dataset order.
  requested: CourseRef[];
  // Requested courses that no schedule can include because of a limit.
  unplaceable: UnplaceableCourse[];
  // How many further courses had to be left out of each schedule to avoid conflicts.
  dropped: number;
  // Pairs of courses whose sections all overlap, reported when something had to be dropped.
  alwaysClash: Array<[CourseRef, CourseRef]>;
  stats: SearchStats;
}

export function toCourseRef(course: Course): CourseRef {
  return { id: course.id, code: course.code, name: course.name };
}

// Stable identity for a schedule, independent of entry order. Used to break ranking ties
// deterministically and to dedupe saved schedules.
export function scheduleSignature(schedule: Schedule): string {
  return schedule.entries
    .map((entry) => entry.section.id)
    .sort()
    .join('-');
}
