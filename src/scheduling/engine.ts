import { DAYS_OF_WEEK, WEEKDAYS, type Course, type Section } from '../domain/types';
import { DayIntervalSet, toSlots, type Slot as MeetingSlot } from '../domain/intervals';
import { alwaysClashingPairs } from './diagnose';
import { MinHeap } from './heap';
import { sectionViolation, type ScheduleFilters, type SectionLimit } from './filters';
import {
  combineScore,
  compactSpacingScore,
  daysScore,
  matchesTimeOfDay,
  scoreSchedule,
} from './scoring';
import {
  scheduleSignature,
  toCourseRef,
  type GenerateResult,
  type ScheduleEntry,
  type ScoredSchedule,
  type SearchStats,
  type UnplaceableCourse,
} from './types';

export interface EngineOptions {
  // How many ranked schedules to keep. Bounds memory on large inputs.
  topK?: number;
  // Pin a specific section per course (courseId -> sectionId). The search only considers
  // the pinned section for that course.
  locks?: Record<string, string>;
  // Most search-tree nodes to visit before giving up and returning the best found so far.
  maxNodes?: number;
  // Turn off branch and bound. Only the tests use this, to prove pruning changes nothing.
  noPruning?: boolean;
}

export const DEFAULT_TOP_K = 100;
export const DEFAULT_MAX_NODES = 400_000;

// Guards the bound comparison against floating-point noise: the bound and the real score
// are computed along different paths and can differ in the last digit.
const EPSILON = 1e-9;

// A section with the per-section numbers the search needs, worked out once up front.
interface Candidate {
  section: Section;
  slots: MeetingSlot[];
  minutes: number; // total class time
  meetings: number;
  timeMatches: number;
  deliveryMatches: number;
}

interface Slot {
  course: Course;
  order: number; // position in the dataset, to keep entries in a stable display order
  candidates: Candidate[];
}

interface Kept {
  schedule: ScoredSchedule;
  signature: string;
}

// Higher score first, then the signature so equal scores always come out in the same order.
function compareKept(a: Kept, b: Kept): number {
  return b.schedule.score - a.schedule.score || a.signature.localeCompare(b.signature);
}

function toCandidate(section: Section, filters: ScheduleFilters): Candidate {
  let timeMatches = 0;
  let deliveryMatches = 0;
  for (const meeting of section.meetings) {
    if (matchesTimeOfDay(meeting.start, filters)) timeMatches++;
    const wantsOnline = filters.delivery === 'online';
    if ((meeting.delivery === 'Online') === wantsOnline) deliveryMatches++;
  }
  const slots = toSlots(section);
  return {
    section,
    slots,
    minutes: slots.reduce((sum, slot) => sum + slot.end - slot.start, 0),
    meetings: section.meetings.length,
    timeMatches,
    deliveryMatches,
  };
}

// Rank conflict-free schedules best-first.
//
// 1. Limits that can be judged per section are applied first, shrinking each course's
//    candidate list. A course left with no candidates is reported, not searched.
// 2. Courses are ordered most-constrained first, so dead ends show up near the root.
// 3. A depth-first search picks one candidate per course, skipping any that overlap what is
//    already booked. It first looks for schedules that fit every course. Only if there are
//    none does it allow one course to be left out, then two, and so on, so the result
//    always fits as many courses as possible.
// 4. The best topK are kept in a bounded min-heap. Once it is full, a branch whose best
//    possible score cannot beat the worst kept schedule is abandoned (branch and bound).
export function generateSchedules(
  courses: Course[],
  selectedCourseIds: Set<string>,
  filters: ScheduleFilters,
  options: EngineOptions = {},
): GenerateResult {
  const topK = options.topK ?? DEFAULT_TOP_K;
  const maxNodes = options.maxNodes ?? DEFAULT_MAX_NODES;
  const locks = options.locks ?? {};

  const requested = courses.filter((course) => selectedCourseIds.has(course.id));
  const unplaceable: UnplaceableCourse[] = [];
  const slots: Slot[] = [];

  requested.forEach((course, order) => {
    const pinned = course.sections.find((section) => section.id === locks[course.id]);
    const pool = pinned ? [pinned] : course.sections;
    const removedBy: Partial<Record<SectionLimit, number>> = {};
    const candidates: Candidate[] = [];
    for (const section of pool) {
      const limit = sectionViolation(section, filters);
      if (limit) removedBy[limit] = (removedBy[limit] ?? 0) + 1;
      else candidates.push(toCandidate(section, filters));
    }
    if (candidates.length === 0) {
      unplaceable.push({
        course: toCourseRef(course),
        removedBy,
        sectionCount: course.sections.length,
        pinned: Boolean(pinned),
      });
    } else {
      slots.push({ course, order, candidates });
    }
  });

  // Fewest candidates first (the "minimum remaining values" heuristic).
  slots.sort((a, b) => a.candidates.length - b.candidates.length || a.order - b.order);
  const n = slots.length;

  // Suffix sums for the bound: over the courses not yet decided, the most meetings that
  // could match each preference and the fewest meetings they could add.
  const maxTime = new Array<number>(n + 1).fill(0);
  const maxDelivery = new Array<number>(n + 1).fill(0);
  const minMeetings = new Array<number>(n + 1).fill(0);
  const maxMinutes = new Array<number>(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const list = slots[i].candidates;
    maxMinutes[i] = maxMinutes[i + 1] + Math.max(...list.map((c) => c.minutes));
    maxTime[i] = maxTime[i + 1] + Math.max(...list.map((c) => c.timeMatches));
    maxDelivery[i] = maxDelivery[i + 1] + Math.max(...list.map((c) => c.deliveryMatches));
    minMeetings[i] = minMeetings[i + 1] + Math.min(...list.map((c) => c.meetings));
  }

  const stats: SearchStats = {
    combinations: n === 0 ? 0 : slots.reduce((total, slot) => total * slot.candidates.length, 1),
    nodes: 0,
    pruned: 0,
    evaluated: 0,
    rejected: { maxGapHours: 0, minDaysOff: 0 },
    truncated: false,
  };

  // Min-heap with the worst kept schedule on top, so it is cheap to compare against and evict.
  const heap = new MinHeap<Kept>((a, b) => compareKept(b, a));
  const booked = new DayIntervalSet();
  const chosen: Array<{ slot: Slot; candidate: Candidate }> = [];

  // Running totals for the current partial schedule.
  const meetingsOnDay = new Array<number>(DAYS_OF_WEEK.length).fill(0);
  let daysUsed = 0;
  let weekdaysUsed = 0;
  let meetings = 0;
  let timeMatches = 0;
  let deliveryMatches = 0;

  const place = (candidate: Candidate) => {
    for (const { day } of candidate.slots) {
      if (meetingsOnDay[day]++ === 0) {
        daysUsed++;
        if (day < WEEKDAYS.length) weekdaysUsed++;
      }
    }
    meetings += candidate.meetings;
    timeMatches += candidate.timeMatches;
    deliveryMatches += candidate.deliveryMatches;
    booked.addSlots(candidate.slots);
  };

  const unplace = (candidate: Candidate) => {
    for (const { day } of candidate.slots) {
      if (--meetingsOnDay[day] === 0) {
        daysUsed--;
        if (day < WEEKDAYS.length) weekdaysUsed--;
      }
    }
    meetings -= candidate.meetings;
    timeMatches -= candidate.timeMatches;
    deliveryMatches -= candidate.deliveryMatches;
    booked.removeSlots(candidate.slots);
  };

  // Best score any completion of the current partial schedule could reach.
  //
  // - Days in use only ever grow, so the days score can only fall.
  // - Waiting time: a class added later can fill an existing gap, minute for minute, but
  //   cannot do better than that. So the final idle time is at least the current idle time
  //   minus the most class minutes the remaining courses could add.
  // - The two fraction criteria get the remaining courses' best-matching sections in the
  //   numerator and their shortest sections in the denominator. When a course may still be
  //   skipped, the fewest-meetings figure no longer holds and is taken as 0.
  // - The "breaks" spacing preference is assumed perfect.
  //
  // At a leaf nothing remains, so for compact spacing this is the exact score.
  const upperBound = (index: number, skipsLeft: number): number => {
    const least = meetings + (skipsLeft > 0 ? 0 : minMeetings[index]);
    const fraction = (matched: number) => (least === 0 ? 1 : Math.min(1, matched / least));
    return combineScore({
      days: daysScore(daysUsed),
      spacing:
        filters.spacing === 'compact'
          ? compactSpacingScore(Math.max(0, booked.idleMinutes() - maxMinutes[index]))
          : 1,
      timeOfDay: filters.timeOfDay === 'any' ? null : fraction(timeMatches + maxTime[index]),
      delivery: filters.delivery === 'any' ? null : fraction(deliveryMatches + maxDelivery[index]),
    });
  };

  const maxGapMinutes = filters.maxGapHours === null ? null : filters.maxGapHours * 60;

  const consider = () => {
    // Gaps can still be filled until the last course is placed, so this limit waits for a
    // complete schedule. It reads the booked intervals directly, before anything is built.
    if (maxGapMinutes !== null && booked.longestGapMinutes() > maxGapMinutes) {
      stats.rejected.maxGapHours++;
      return;
    }

    const entries: ScheduleEntry[] = [...chosen]
      .sort((a, b) => a.slot.order - b.slot.order)
      .map(({ slot, candidate }) => ({
        course: toCourseRef(slot.course),
        section: candidate.section,
      }));

    stats.evaluated++;
    const { score, breakdown } = scoreSchedule(entries, filters);
    const schedule: ScoredSchedule = { entries, courseCount: entries.length, score, breakdown };
    const kept: Kept = { schedule, signature: scheduleSignature(schedule) };

    if (heap.size < topK) {
      heap.push(kept);
    } else if (compareKept(kept, heap.peek()!) < 0) {
      heap.pop();
      heap.push(kept);
    }
  };

  const search = (index: number, skipsLeft: number) => {
    if (stats.truncated) return;
    if (++stats.nodes > maxNodes) {
      stats.truncated = true;
      return;
    }
    // Exactly `skipsLeft` more courses must be left out; not enough courses remain for that.
    if (skipsLeft > n - index) return;

    if (index === n) {
      consider();
      return;
    }

    const slot = slots[index];
    for (const candidate of slot.candidates) {
      if (booked.conflictsSlots(candidate.slots)) continue;
      place(candidate);
      if (WEEKDAYS.length - weekdaysUsed < filters.minDaysOff) {
        // "At least N weekdays free" can be decided early: used days never free up again.
        stats.rejected.minDaysOff++;
      } else if (
        !options.noPruning &&
        heap.size >= topK &&
        upperBound(index + 1, skipsLeft) < heap.peek()!.schedule.score - EPSILON
      ) {
        // Strictly worse only: a branch that could tie the worst kept schedule is still
        // explored, so the ranking does not depend on the order the tree is walked in.
        stats.pruned++;
      } else {
        chosen.push({ slot, candidate });
        search(index + 1, skipsLeft);
        chosen.pop();
      }
      unplace(candidate);
    }

    if (skipsLeft > 0) search(index + 1, skipsLeft - 1);
  };

  // Iterative deepening on the number of courses left out. Stops at the first level that
  // produces anything, which is by construction the largest set of courses that fits.
  let dropped = 0;
  for (; dropped < n; dropped++) {
    search(0, dropped);
    if (heap.size > 0 || stats.truncated) break;
  }
  if (heap.size === 0) dropped = 0;

  const schedules = heap
    .toSortedArray()
    .reverse()
    .map((kept) => kept.schedule);

  const needsDiagnosis = n > 1 && (dropped > 0 || schedules.length === 0);

  return {
    schedules,
    requested: requested.map(toCourseRef),
    unplaceable,
    dropped,
    alwaysClash: needsDiagnosis
      ? alwaysClashingPairs(
          slots.map((slot) => ({
            course: slot.course,
            sections: slot.candidates.map((candidate) => candidate.section),
          })),
        )
      : [],
    stats,
  };
}
