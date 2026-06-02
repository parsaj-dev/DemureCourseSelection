import type { Meeting, Section } from './types';
import { rangesOverlap, timeToMinutes } from './time';

// Two meetings conflict if they share a day and their time ranges overlap.
export function meetingsConflict(a: Meeting, b: Meeting): boolean {
  if (a.day !== b.day) return false;
  return rangesOverlap(
    timeToMinutes(a.start),
    timeToMinutes(a.end),
    timeToMinutes(b.start),
    timeToMinutes(b.end),
  );
}

// Two sections conflict if any of their meetings conflict.
export function sectionsConflict(a: Section, b: Section): boolean {
  for (const ma of a.meetings) {
    for (const mb of b.meetings) {
      if (meetingsConflict(ma, mb)) return true;
    }
  }
  return false;
}
