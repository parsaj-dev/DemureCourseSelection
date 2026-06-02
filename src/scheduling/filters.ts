import { sectionDays, sectionDeliveryMode } from '../domain/section';
import { timeToMinutes } from '../domain/time';
import { WEEKDAYS } from '../domain/types';
import type { DayOfWeek } from '../domain/types';
import type { ScheduleEntry } from './types';

export type TimeOfDay = 'any' | 'morning' | 'afternoon' | 'evening';
export type DeliveryPreference = 'any' | 'online' | 'inPerson' | 'hybrid';
export type Compactness = 'any' | 'compact' | 'spread';
export type DaysOff = 'any' | 'oneDay' | 'twoDays';

export interface ScheduleFilters {
  isEnabled: boolean;
  delivery: DeliveryPreference;
  timeOfDay: TimeOfDay;
  compactness: Compactness;
  daysOff: DaysOff;
  // Hard limits, all optional. Empty / null means "no limit".
  earliestStart: string | null; // 'HH:MM', no class may start before this
  latestEnd: string | null; // 'HH:MM', no class may end after this
  maxGapHours: number | null; // no day may have a gap larger than this
  requiredFreeDays: DayOfWeek[]; // these weekdays must have no classes
  avoidInstructors: string[]; // skip sections taught by these instructors
}

export const defaultFilters: ScheduleFilters = {
  isEnabled: false,
  delivery: 'any',
  timeOfDay: 'any',
  compactness: 'any',
  daysOff: 'any',
  earliestStart: null,
  latestEnd: null,
  maxGapHours: null,
  requiredFreeDays: [],
  avoidInstructors: [],
};

// Time-of-day buckets as [startHour, endHour) in 24-hour time.
const TIME_RANGES: Record<Exclude<TimeOfDay, 'any'>, { start: number; end: number }> = {
  morning: { start: 8, end: 12 },
  afternoon: { start: 12, end: 17 },
  evening: { start: 17, end: 21 },
};

function entryMeetings(entries: ScheduleEntry[]) {
  return entries.flatMap((entry) => entry.section.meetings);
}

function activeWeekdaysOff(entries: ScheduleEntry[]): number {
  const active = new Set<DayOfWeek>();
  for (const entry of entries) {
    for (const day of sectionDays(entry.section)) active.add(day);
  }
  const usedWeekdays = WEEKDAYS.filter((day) => active.has(day)).length;
  return WEEKDAYS.length - usedWeekdays;
}

// The delivery and time-of-day checks accept a schedule when a majority of meetings match,
// which keeps the preference soft. This mirrors the original behavior; Phase 2 replaces it
// with a weighted score.
function passesDelivery(entries: ScheduleEntry[], pref: DeliveryPreference): boolean {
  if (pref === 'any') return true;

  const modes = entries.map((entry) => sectionDeliveryMode(entry.section));
  const hasOnline = modes.some((m) => m === 'Online' || m === 'Hybrid');
  const hasInPerson = modes.some((m) => m === 'In-person' || m === 'Hybrid');

  if (pref === 'hybrid') return hasOnline && hasInPerson;

  const meetings = entryMeetings(entries);
  if (meetings.length === 0) return true;
  const online = meetings.filter((m) => m.delivery === 'Online').length;
  if (pref === 'online') return online >= meetings.length / 2;
  return meetings.length - online >= meetings.length / 2;
}

function passesTimeOfDay(entries: ScheduleEntry[], pref: TimeOfDay): boolean {
  if (pref === 'any') return true;
  const range = TIME_RANGES[pref];
  const meetings = entryMeetings(entries);
  if (meetings.length === 0) return true;
  const inRange = meetings.filter((m) => {
    const start = timeToMinutes(m.start);
    return start >= range.start * 60 && start < range.end * 60;
  }).length;
  return inRange >= meetings.length / 2;
}

function passesCompactness(entries: ScheduleEntry[], pref: Compactness): boolean {
  if (pref === 'any') return true;

  const byDay = new Map<DayOfWeek, Array<{ start: number; end: number }>>();
  for (const m of entryMeetings(entries)) {
    const list = byDay.get(m.day) ?? [];
    list.push({ start: timeToMinutes(m.start), end: timeToMinutes(m.end) });
    byDay.set(m.day, list);
  }

  let daysWithGaps = 0;
  let validDays = 0;
  for (const meetings of byDay.values()) {
    if (meetings.length < 2) continue;
    daysWithGaps++;
    meetings.sort((a, b) => a.start - b.start);

    let valid = true;
    for (let i = 1; i < meetings.length; i++) {
      const gapHours = (meetings[i].start - meetings[i - 1].end) / 60;
      if (pref === 'compact' && gapHours > 2) valid = false;
      if (pref === 'spread' && gapHours < 1) valid = false;
    }
    if (valid) validDays++;
  }

  if (daysWithGaps === 0) return true;
  return validDays >= daysWithGaps / 2;
}

function passesTimeBounds(entries: ScheduleEntry[], filters: ScheduleFilters): boolean {
  const earliest = filters.earliestStart ? timeToMinutes(filters.earliestStart) : null;
  const latest = filters.latestEnd ? timeToMinutes(filters.latestEnd) : null;
  if (earliest === null && latest === null) return true;

  for (const meeting of entryMeetings(entries)) {
    if (earliest !== null && timeToMinutes(meeting.start) < earliest) return false;
    if (latest !== null && timeToMinutes(meeting.end) > latest) return false;
  }
  return true;
}

function passesMaxGap(entries: ScheduleEntry[], maxGapHours: number | null): boolean {
  if (maxGapHours === null) return true;
  const limit = maxGapHours * 60;

  const byDay = new Map<DayOfWeek, Array<{ start: number; end: number }>>();
  for (const meeting of entryMeetings(entries)) {
    const list = byDay.get(meeting.day) ?? [];
    list.push({ start: timeToMinutes(meeting.start), end: timeToMinutes(meeting.end) });
    byDay.set(meeting.day, list);
  }

  for (const list of byDay.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      if (list[i].start - list[i - 1].end > limit) return false;
    }
  }
  return true;
}

function passesRequiredFreeDays(entries: ScheduleEntry[], requiredFreeDays: DayOfWeek[]): boolean {
  if (requiredFreeDays.length === 0) return true;
  const active = new Set<DayOfWeek>();
  for (const meeting of entryMeetings(entries)) active.add(meeting.day);
  return requiredFreeDays.every((day) => !active.has(day));
}

function passesAvoidInstructors(entries: ScheduleEntry[], avoid: string[]): boolean {
  if (avoid.length === 0) return true;
  const blocked = new Set(avoid.map((name) => name.trim().toLowerCase()));
  return entries.every((entry) => {
    const instructor = entry.section.instructor?.trim().toLowerCase();
    return !instructor || !blocked.has(instructor);
  });
}

// A schedule passes when it satisfies every enabled preference.
export function matchesFilters(entries: ScheduleEntry[], filters: ScheduleFilters): boolean {
  if (!filters.isEnabled) return true;

  if (filters.daysOff !== 'any') {
    const off = activeWeekdaysOff(entries);
    if (filters.daysOff === 'oneDay' && off < 1) return false;
    if (filters.daysOff === 'twoDays' && off < 2) return false;
  }

  return (
    passesDelivery(entries, filters.delivery) &&
    passesTimeOfDay(entries, filters.timeOfDay) &&
    passesCompactness(entries, filters.compactness) &&
    passesTimeBounds(entries, filters) &&
    passesMaxGap(entries, filters.maxGapHours) &&
    passesRequiredFreeDays(entries, filters.requiredFreeDays) &&
    passesAvoidInstructors(entries, filters.avoidInstructors)
  );
}
