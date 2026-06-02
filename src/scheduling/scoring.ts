import { timeToMinutes } from '../domain/time';
import { WEEKDAYS, type DayOfWeek } from '../domain/types';
import type { ScheduleFilters } from './filters';
import type { ScheduleEntry } from './types';

// Each enabled schedule is graded on a handful of normalized [0, 1] criteria and combined
// into a single weighted score, so results come out best-first instead of in an arbitrary
// order. Coverage is weighted high enough to dominate: a schedule that fits more of the
// requested courses always outranks one that fits fewer, and the softer criteria only break
// ties among schedules with the same coverage.

export interface ScoreBreakdown {
  coverage: number;
  gaps: number;
  daysOff: number;
  timeOfDay: number;
  delivery: number;
}

export interface ScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
}

export const SCORE_WEIGHTS = {
  coverage: 1000,
  gaps: 25,
  daysOff: 20,
  timeOfDay: 15,
  delivery: 10,
} as const;

// Total idle time above this (in minutes) is treated as maximally bad for the gap score.
const GAP_CAP_MINUTES = 8 * 60;

const TIME_RANGES: Record<'morning' | 'afternoon' | 'evening', { start: number; end: number }> = {
  morning: { start: 8 * 60, end: 12 * 60 },
  afternoon: { start: 12 * 60, end: 17 * 60 },
  evening: { start: 17 * 60, end: 21 * 60 },
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function meetingsOf(entries: ScheduleEntry[]) {
  return entries.flatMap((entry) => entry.section.meetings);
}

// Sum of idle minutes between consecutive meetings on each day.
function totalGapMinutes(entries: ScheduleEntry[]): number {
  const byDay = new Map<DayOfWeek, Array<{ start: number; end: number }>>();
  for (const meeting of meetingsOf(entries)) {
    const list = byDay.get(meeting.day) ?? [];
    list.push({ start: timeToMinutes(meeting.start), end: timeToMinutes(meeting.end) });
    byDay.set(meeting.day, list);
  }

  let total = 0;
  for (const list of byDay.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      total += Math.max(0, list[i].start - list[i - 1].end);
    }
  }
  return total;
}

function freeWeekdays(entries: ScheduleEntry[]): number {
  const used = new Set<DayOfWeek>();
  for (const meeting of meetingsOf(entries)) used.add(meeting.day);
  return WEEKDAYS.filter((day) => !used.has(day)).length;
}

function timeOfDayScore(entries: ScheduleEntry[], filters: ScheduleFilters): number {
  if (!filters.isEnabled || filters.timeOfDay === 'any') return 1;
  const range = TIME_RANGES[filters.timeOfDay];
  const meetings = meetingsOf(entries);
  if (meetings.length === 0) return 1;
  const inRange = meetings.filter((m) => {
    const start = timeToMinutes(m.start);
    return start >= range.start && start < range.end;
  }).length;
  return inRange / meetings.length;
}

function deliveryScore(entries: ScheduleEntry[], filters: ScheduleFilters): number {
  if (!filters.isEnabled || filters.delivery === 'any') return 1;
  const meetings = meetingsOf(entries);
  if (meetings.length === 0) return 1;
  const online = meetings.filter((m) => m.delivery === 'Online').length;

  if (filters.delivery === 'online') return online / meetings.length;
  if (filters.delivery === 'inPerson') return (meetings.length - online) / meetings.length;
  // Hybrid: best when the split between online and in-person is even.
  const onlineFraction = online / meetings.length;
  return 1 - Math.abs(0.5 - onlineFraction) * 2;
}

export function scoreSchedule(
  entries: ScheduleEntry[],
  totalCourses: number,
  filters: ScheduleFilters,
): ScoreResult {
  const coverage = totalCourses === 0 ? 0 : entries.length / totalCourses;

  // "Spread" preference inverts the gap score so bigger gaps are rewarded instead.
  const gapFraction = clamp01(totalGapMinutes(entries) / GAP_CAP_MINUTES);
  const wantsSpread = filters.isEnabled && filters.compactness === 'spread';
  const gaps = wantsSpread ? gapFraction : 1 - gapFraction;

  const daysOff = freeWeekdays(entries) / WEEKDAYS.length;
  const timeOfDay = timeOfDayScore(entries, filters);
  const delivery = deliveryScore(entries, filters);

  const breakdown: ScoreBreakdown = { coverage, gaps, daysOff, timeOfDay, delivery };

  const score =
    SCORE_WEIGHTS.coverage * coverage +
    SCORE_WEIGHTS.gaps * gaps +
    SCORE_WEIGHTS.daysOff * daysOff +
    SCORE_WEIGHTS.timeOfDay * timeOfDay +
    SCORE_WEIGHTS.delivery * delivery;

  return { score, breakdown };
}

// A 0-100 quality reading from the soft criteria only (coverage excluded, since dropped
// courses are usually out of the student's hands). Useful as a friendly "how nice is this
// schedule" badge in the UI.
export function softQualityPercent(breakdown: ScoreBreakdown): number {
  const softMax =
    SCORE_WEIGHTS.gaps + SCORE_WEIGHTS.daysOff + SCORE_WEIGHTS.timeOfDay + SCORE_WEIGHTS.delivery;
  const soft =
    SCORE_WEIGHTS.gaps * breakdown.gaps +
    SCORE_WEIGHTS.daysOff * breakdown.daysOff +
    SCORE_WEIGHTS.timeOfDay * breakdown.timeOfDay +
    SCORE_WEIGHTS.delivery * breakdown.delivery;
  return Math.round((soft / softMax) * 100);
}

// Largest score any extension of a partial schedule could reach: assume every remaining
// course gets placed and every soft criterion is perfect. Used by the search to prune
// branches that cannot crack the current top-K (branch and bound).
export function optimisticBound(
  placedCourses: number,
  remainingCourses: number,
  totalCourses: number,
): number {
  const maxCoverage = totalCourses === 0 ? 0 : (placedCourses + remainingCourses) / totalCourses;
  return (
    SCORE_WEIGHTS.coverage * maxCoverage +
    SCORE_WEIGHTS.gaps +
    SCORE_WEIGHTS.daysOff +
    SCORE_WEIGHTS.timeOfDay +
    SCORE_WEIGHTS.delivery
  );
}
