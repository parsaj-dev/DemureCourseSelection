import { routeHref } from '../app/router';
import type { ScheduleEntry } from '../scheduling/types';
import { encodeSchedule } from './codec';

// Full link to a timetable, with the timetable itself packed into the hash.
export function shareUrl(entries: ScheduleEntry[]): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${routeHref({ name: 'shared', payload: encodeSchedule(entries) })}`;
}
