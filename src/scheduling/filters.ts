import { timeToMinutes } from '../domain/time';
import { WEEKDAYS } from '../domain/types';
import type { DayOfWeek, Section } from '../domain/types';
import type { ScheduleEntry } from './types';

// What the student asks for comes in two kinds, and the engine treats them differently.
//
// Limits must hold: a schedule that breaks one is never shown. Most of them can be judged
// one section at a time, so they are applied before the search starts.
//
// Preferences only rank: every conflict-free schedule is still a candidate, and the ones
// that fit the preferences better come first (see scoring.ts).

export type TimeOfDay = 'any' | 'morning' | 'afternoon' | 'evening';
export type DeliveryPreference = 'any' | 'online' | 'inPerson';
export type Spacing = 'compact' | 'breaks';

export interface ScheduleFilters {
  // Preferences.
  timeOfDay: TimeOfDay;
  delivery: DeliveryPreference;
  spacing: Spacing;
  // Limits. null / 0 / empty means "no limit".
  earliestStart: string | null; // 'HH:MM', no class may start before this
  latestEnd: string | null; // 'HH:MM', no class may end after this
  maxGapHours: number | null; // no day may have an idle gap longer than this
  minDaysOff: number; // at least this many weekdays (Mon to Fri) with no classes
  requiredFreeDays: DayOfWeek[]; // these days must have no classes
  avoidInstructors: string[]; // never pick a section taught by these people
}

export const defaultFilters: ScheduleFilters = {
  timeOfDay: 'any',
  delivery: 'any',
  spacing: 'compact',
  earliestStart: null,
  latestEnd: null,
  maxGapHours: null,
  minDaysOff: 0,
  requiredFreeDays: [],
  avoidInstructors: [],
};

// Time-of-day buckets in minutes since midnight, [start, end). A meeting belongs to the
// bucket its start time falls in.
export const TIME_RANGES: Record<Exclude<TimeOfDay, 'any'>, { start: number; end: number }> = {
  morning: { start: 0, end: 12 * 60 },
  afternoon: { start: 12 * 60, end: 17 * 60 },
  evening: { start: 17 * 60, end: 24 * 60 },
};

// The limits that can be decided by looking at a single section.
export type SectionLimit = 'earliestStart' | 'latestEnd' | 'requiredFreeDays' | 'avoidInstructors';

// The limits that only make sense for a whole schedule.
export type ScheduleLimit = 'maxGapHours' | 'minDaysOff';

// First limit this section breaks on its own, or null when it is allowed.
export function sectionViolation(section: Section, filters: ScheduleFilters): SectionLimit | null {
  if (filters.avoidInstructors.length > 0 && section.instructor) {
    const name = section.instructor.trim().toLowerCase();
    if (filters.avoidInstructors.some((avoid) => avoid.trim().toLowerCase() === name)) {
      return 'avoidInstructors';
    }
  }

  const earliest = filters.earliestStart ? timeToMinutes(filters.earliestStart) : null;
  const latest = filters.latestEnd ? timeToMinutes(filters.latestEnd) : null;
  for (const meeting of section.meetings) {
    if (filters.requiredFreeDays.includes(meeting.day)) return 'requiredFreeDays';
    if (earliest !== null && timeToMinutes(meeting.start) < earliest) return 'earliestStart';
    if (latest !== null && timeToMinutes(meeting.end) > latest) return 'latestEnd';
  }
  return null;
}

// Longest idle stretch between two consecutive meetings on the same day, in minutes.
export function longestGapMinutes(entries: ScheduleEntry[]): number {
  const byDay = new Map<DayOfWeek, Array<{ start: number; end: number }>>();
  for (const entry of entries) {
    for (const meeting of entry.section.meetings) {
      const list = byDay.get(meeting.day) ?? [];
      list.push({ start: timeToMinutes(meeting.start), end: timeToMinutes(meeting.end) });
      byDay.set(meeting.day, list);
    }
  }

  let longest = 0;
  for (const list of byDay.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      longest = Math.max(longest, list[i].start - list[i - 1].end);
    }
  }
  return longest;
}

export function freeWeekdayCount(entries: ScheduleEntry[]): number {
  const used = new Set<DayOfWeek>();
  for (const entry of entries) {
    for (const meeting of entry.section.meetings) used.add(meeting.day);
  }
  return WEEKDAYS.filter((day) => !used.has(day)).length;
}

// First whole-schedule limit a complete schedule breaks, or null when it passes. The
// per-section limits are not rechecked here: the engine never offers those sections.
export function scheduleViolation(
  entries: ScheduleEntry[],
  filters: ScheduleFilters,
): ScheduleLimit | null {
  if (filters.minDaysOff > 0 && freeWeekdayCount(entries) < filters.minDaysOff) {
    return 'minDaysOff';
  }
  if (filters.maxGapHours !== null && longestGapMinutes(entries) > filters.maxGapHours * 60) {
    return 'maxGapHours';
  }
  return null;
}

// True when a schedule satisfies every limit. The engine uses the two halves separately;
// this is the plain definition, used to check saved or shared schedules and in tests.
export function matchesFilters(entries: ScheduleEntry[], filters: ScheduleFilters): boolean {
  return (
    entries.every((entry) => sectionViolation(entry.section, filters) === null) &&
    scheduleViolation(entries, filters) === null
  );
}

// How many limits and preferences differ from the defaults, for the "3 active" hint.
export function activeFilterCount(filters: ScheduleFilters): number {
  let count = 0;
  if (filters.timeOfDay !== 'any') count++;
  if (filters.delivery !== 'any') count++;
  if (filters.spacing !== 'compact') count++;
  if (filters.earliestStart) count++;
  if (filters.latestEnd) count++;
  if (filters.maxGapHours !== null) count++;
  if (filters.minDaysOff > 0) count++;
  if (filters.requiredFreeDays.length > 0) count++;
  if (filters.avoidInstructors.length > 0) count++;
  return count;
}
