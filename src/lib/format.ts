import { formatTime12h } from '../domain/time';
import type { DayOfWeek } from '../domain/types';

// "1h 30m", "45m", "2h". Used wherever a length of time is shown.
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

// "9:00 AM" becomes "9 AM" when on the hour; keeps the grid's time gutter narrow.
export function formatHour(time: string): string {
  return formatTime12h(time).replace(':00', '');
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime12h(start)} to ${formatTime12h(end)}`;
}

export function shortDay(day: DayOfWeek): string {
  return day.slice(0, 3);
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function formatCount(value: number): string {
  return value.toLocaleString('en-CA');
}

interface MeetingLike {
  day: DayOfWeek;
  start: string;
  end: string;
  delivery: string;
}

// Collapses a section's meetings into lines like "Mon, Wed 8:00 AM to 9:30 AM", grouping
// the days that share the same time and delivery.
export function summarizeMeetings(meetings: MeetingLike[]): string[] {
  const groups = new Map<string, { days: DayOfWeek[]; text: string }>();
  for (const meeting of meetings) {
    const key = `${meeting.start}-${meeting.end}-${meeting.delivery}`;
    const group = groups.get(key) ?? {
      days: [],
      text: `${formatTimeRange(meeting.start, meeting.end)}${meeting.delivery === 'Online' ? ', online' : ''}`,
    };
    group.days.push(meeting.day);
    groups.set(key, group);
  }
  return [...groups.values()].map(
    (group) => `${group.days.map(shortDay).join(', ')} ${group.text}`,
  );
}

// Tight range for timetable blocks: "2-4 PM", "10 AM-12 PM", "4-5:30 PM".
export function formatTimeRangeShort(start: string, end: string): string {
  const from = formatHour(start);
  const to = formatHour(end);
  const samePeriod = from.slice(-2) === to.slice(-2);
  return `${samePeriod ? from.slice(0, -3) : from}-${to}`;
}
