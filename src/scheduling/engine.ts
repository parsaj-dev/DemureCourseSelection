import type { Course } from '../domain/types';
import { DayIntervalSet } from '../domain/intervals';
import { MinHeap } from './heap';
import { matchesFilters, type ScheduleFilters } from './filters';
import { optimisticBound, scoreSchedule } from './scoring';
import { toCourseRef, type GenerateResult, type ScheduleEntry, type ScoredSchedule } from './types';

export interface EngineOptions {
  // Maximum number of ranked schedules to keep. Bounds memory on large inputs.
  topK?: number;
  // Pin a specific section per course (courseId -> sectionId). The search only considers the
  // locked section for that course, so every result that includes the course uses it.
  locks?: Record<string, string>;
}

const DEFAULT_TOP_K = 200;

interface Choice {
  course: Course;
  section: Course['sections'][number];
}

// Rank conflict-free schedules best-first. For each requested course the search tries every
// section that does not clash with the sections already chosen (skipping a course entirely
// when nothing fits), scores each complete schedule, and keeps only the best topK in a
// bounded min-heap. Once that heap is full, branches whose best possible score cannot beat
// the worst kept schedule are pruned (branch and bound).
export function generateSchedules(
  courses: Course[],
  selectedCourseIds: Set<string>,
  filters: ScheduleFilters,
  options: EngineOptions = {},
): GenerateResult {
  const topK = options.topK ?? DEFAULT_TOP_K;
  const locks = options.locks ?? {};
  const selected = courses.filter(
    (course) => selectedCourseIds.has(course.id) && course.sections.length > 0,
  );
  const totalCourses = selected.length;

  // Min-heap ordered by score then a stable key, so the worst kept schedule is always on top
  // and cheap to evict.
  const heap = new MinHeap<ScoredSchedule>(
    (a, b) => a.score - b.score || scheduleKey(b).localeCompare(scheduleKey(a)),
  );

  const booked = new DayIntervalSet();
  const current: Choice[] = [];
  let evaluated = 0;

  const consider = () => {
    const entries: ScheduleEntry[] = current.map((c) => ({
      course: toCourseRef(c.course),
      section: c.section,
    }));
    if (!matchesFilters(entries, filters)) return;

    evaluated++;
    const { score, breakdown } = scoreSchedule(entries, totalCourses, filters);
    const schedule: ScoredSchedule = { entries, courseCount: entries.length, score, breakdown };

    if (heap.size < topK) {
      heap.push(schedule);
    } else if (score > heap.peek()!.score) {
      heap.pop();
      heap.push(schedule);
    }
  };

  const search = (index: number) => {
    if (index === selected.length) {
      consider();
      return;
    }

    // Branch and bound: once the heap is full, give up on a branch that cannot possibly
    // produce a schedule good enough to displace the current worst kept one.
    if (heap.size >= topK) {
      const bound = optimisticBound(current.length, selected.length - index, totalCourses);
      if (bound <= heap.peek()!.score) return;
    }

    const course = selected[index];
    const lockedId = locks[course.id];
    const candidates = lockedId
      ? course.sections.filter((s) => s.id === lockedId)
      : course.sections;

    let placedAny = false;
    for (const section of candidates) {
      if (booked.conflicts(section)) continue;
      placedAny = true;
      booked.add(section);
      current.push({ course, section });
      search(index + 1);
      current.pop();
      booked.remove(section);
    }

    if (!placedAny) {
      search(index + 1);
    }
  };

  search(0);

  const schedules = heap
    .toSortedArray()
    .sort((a, b) => b.score - a.score || scheduleKey(a).localeCompare(scheduleKey(b)));

  return {
    schedules,
    stats: { evaluated, returned: schedules.length, courseIds: selected.map((c) => c.id) },
  };
}

function scheduleKey(schedule: ScoredSchedule): string {
  return schedule.entries
    .map((entry) => entry.section.id)
    .sort()
    .join('-');
}
