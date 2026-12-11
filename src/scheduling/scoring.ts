import { timeToMinutes } from '../domain/time';
import { DAYS_OF_WEEK, type DayOfWeek } from '../domain/types';
import { TIME_RANGES, type ScheduleFilters } from './filters';
import type { ScheduleEntry } from './types';

// A schedule is graded on up to four criteria, each normalized to [0, 1], and the grades
// are combined into one score out of 100. Two criteria always apply (fewer days with
// classes, and how the classes sit within a day). The other two only count when the
// student has stated a preference, so "no preference" never hands out free points.

export interface ScoreBreakdown {
  days: number;
  spacing: number;
  // null when the student has no preference, so the criterion is left out of the score.
  timeOfDay: number | null;
  delivery: number | null;
}

export type Criterion = keyof ScoreBreakdown;

export interface ScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
}

export const SCORE_WEIGHTS: Record<Criterion, number> = {
  days: 35,
  spacing: 30,
  timeOfDay: 20,
  delivery: 15,
};

// Weekly idle time at or above this (in minutes) scores zero on compact spacing.
const IDLE_CAP_MINUTES = 8 * 60;

// With the "breaks" preference, a pause this long between two classes counts as a break.
const BREAK_MIN_MINUTES = 30;
const BREAK_MAX_MINUTES = 120;

// Plain facts about a schedule. The UI shows these, and the score is computed from them.
export interface ScheduleFacts {
  daysWithClasses: number;
  days: DayOfWeek[];
  earliestStart: string | null;
  latestEnd: string | null;
  // Idle minutes between consecutive classes, summed over the week.
  idleMinutes: number;
  longestGapMinutes: number;
  // Pairs of consecutive classes on the same day, and how many have a 30 to 120 min pause.
  transitions: number;
  breaks: number;
  classMinutes: number;
  meetings: number;
  onlineMeetings: number;
}

export function scheduleFacts(entries: ScheduleEntry[]): ScheduleFacts {
  const byDay = new Map<DayOfWeek, Array<{ start: number; end: number }>>();
  let meetings = 0;
  let onlineMeetings = 0;
  let classMinutes = 0;
  let earliest: string | null = null;
  let latest: string | null = null;

  for (const entry of entries) {
    for (const meeting of entry.section.meetings) {
      const start = timeToMinutes(meeting.start);
      const end = timeToMinutes(meeting.end);
      const list = byDay.get(meeting.day) ?? [];
      list.push({ start, end });
      byDay.set(meeting.day, list);

      meetings++;
      if (meeting.delivery === 'Online') onlineMeetings++;
      classMinutes += end - start;
      if (earliest === null || start < timeToMinutes(earliest)) earliest = meeting.start;
      if (latest === null || end > timeToMinutes(latest)) latest = meeting.end;
    }
  }

  let idleMinutes = 0;
  let longestGapMinutes = 0;
  let transitions = 0;
  let breaks = 0;
  for (const list of byDay.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      const gap = Math.max(0, list[i].start - list[i - 1].end);
      idleMinutes += gap;
      longestGapMinutes = Math.max(longestGapMinutes, gap);
      transitions++;
      if (gap >= BREAK_MIN_MINUTES && gap <= BREAK_MAX_MINUTES) breaks++;
    }
  }

  return {
    daysWithClasses: byDay.size,
    days: DAYS_OF_WEEK.filter((day) => byDay.has(day)),
    earliestStart: earliest,
    latestEnd: latest,
    idleMinutes,
    longestGapMinutes,
    transitions,
    breaks,
    classMinutes,
    meetings,
    onlineMeetings,
  };
}

// Fewer days with classes is better. One day scores 1, all seven score 0.
export function daysScore(daysWithClasses: number): number {
  if (daysWithClasses <= 1) return 1;
  return (DAYS_OF_WEEK.length - daysWithClasses) / (DAYS_OF_WEEK.length - 1);
}

// Less waiting between classes is better. No idle time scores 1, eight hours a week or
// more scores 0.
export function compactSpacingScore(idleMinutes: number): number {
  return 1 - Math.min(1, idleMinutes / IDLE_CAP_MINUTES);
}

function spacingScore(facts: ScheduleFacts, filters: ScheduleFilters): number {
  if (filters.spacing === 'breaks') {
    return facts.transitions === 0 ? 1 : facts.breaks / facts.transitions;
  }
  return compactSpacingScore(facts.idleMinutes);
}

// Does this meeting count toward the time-of-day preference?
export function matchesTimeOfDay(start: string, filters: ScheduleFilters): boolean {
  if (filters.timeOfDay === 'any') return true;
  const range = TIME_RANGES[filters.timeOfDay];
  const minutes = timeToMinutes(start);
  return minutes >= range.start && minutes < range.end;
}

function timeOfDayScore(entries: ScheduleEntry[], filters: ScheduleFilters): number | null {
  if (filters.timeOfDay === 'any') return null;
  let total = 0;
  let matching = 0;
  for (const entry of entries) {
    for (const meeting of entry.section.meetings) {
      total++;
      if (matchesTimeOfDay(meeting.start, filters)) matching++;
    }
  }
  return total === 0 ? 1 : matching / total;
}

function deliveryScore(facts: ScheduleFacts, filters: ScheduleFilters): number | null {
  if (filters.delivery === 'any') return null;
  if (facts.meetings === 0) return 1;
  const online = facts.onlineMeetings / facts.meetings;
  return filters.delivery === 'online' ? online : 1 - online;
}

// Weighted mean of the criteria that apply, scaled to 0-100. Also used by the search with
// optimistic per-criterion values to get an upper bound, which is valid because the result
// never decreases when any single criterion increases.
export function combineScore(breakdown: ScoreBreakdown): number {
  let weighted = 0;
  let weights = 0;
  for (const key of Object.keys(SCORE_WEIGHTS) as Criterion[]) {
    const value = breakdown[key];
    if (value === null) continue;
    weighted += SCORE_WEIGHTS[key] * value;
    weights += SCORE_WEIGHTS[key];
  }
  return (weighted / weights) * 100;
}

export function scoreSchedule(entries: ScheduleEntry[], filters: ScheduleFilters): ScoreResult {
  const facts = scheduleFacts(entries);
  const breakdown: ScoreBreakdown = {
    days: daysScore(facts.daysWithClasses),
    spacing: spacingScore(facts, filters),
    timeOfDay: timeOfDayScore(entries, filters),
    delivery: deliveryScore(facts, filters),
  };
  return { score: combineScore(breakdown), breakdown };
}
