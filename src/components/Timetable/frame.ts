import { DAYS_OF_WEEK, WEEKDAYS, type DayOfWeek } from '../../domain/types';
import { timeToMinutes } from '../../domain/time';
import type { ScheduleEntry } from '../../scheduling/types';

export interface TimeWindow {
  start: number; // minutes since midnight, on the hour
  end: number;
}

// Hours the grid needs to show for a set of schedules, rounded out to whole hours. Passing
// the same window to every schedule in a ranking keeps the grid still while paging.
export function timeWindow(schedules: ScheduleEntry[][]): TimeWindow {
  let start = 24 * 60;
  let end = 0;
  for (const entries of schedules) {
    for (const entry of entries) {
      for (const meeting of entry.section.meetings) {
        start = Math.min(start, timeToMinutes(meeting.start));
        end = Math.max(end, timeToMinutes(meeting.end));
      }
    }
  }
  if (end === 0) return { start: 9 * 60, end: 17 * 60 };
  return { start: Math.floor(start / 60) * 60, end: Math.ceil(end / 60) * 60 };
}

// Weekdays always show; Saturday and Sunday only when something meets then.
export function visibleDays(schedules: ScheduleEntry[][]): DayOfWeek[] {
  const used = new Set<DayOfWeek>();
  for (const entries of schedules) {
    for (const entry of entries) {
      for (const meeting of entry.section.meetings) used.add(meeting.day);
    }
  }
  return DAYS_OF_WEEK.filter((day) => WEEKDAYS.includes(day) || used.has(day));
}
