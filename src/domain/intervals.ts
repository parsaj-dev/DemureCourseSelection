import { rangesOverlap, timeToMinutes } from './time';
import type { DayOfWeek, Meeting, Section } from './types';

interface Interval {
  start: number;
  end: number;
}

// Sweep-line overlap check: bucket meetings by day, sort each day by start time, and compare
// only adjacent intervals. O(n log n) instead of the naive O(n^2) all-pairs scan. Used to
// validate a whole schedule at once.
export function hasOverlap(meetings: Meeting[]): boolean {
  const byDay = new Map<DayOfWeek, Interval[]>();
  for (const m of meetings) {
    const list = byDay.get(m.day) ?? [];
    list.push({ start: timeToMinutes(m.start), end: timeToMinutes(m.end) });
    byDay.set(m.day, list);
  }

  for (const list of byDay.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      // Sorted by start, so a clash can only be with the immediately previous interval.
      if (list[i].start < list[i - 1].end) return true;
    }
  }
  return false;
}

// Incremental, per-day index of booked intervals. The search adds and removes sections as it
// explores, and asks whether a candidate section conflicts. Each day's intervals are kept
// sorted and non-overlapping, so a conflict check only has to look at the two neighbors of
// the candidate's insertion point: an O(log n) binary search rather than a full scan.
export class DayIntervalSet {
  private readonly byDay = new Map<DayOfWeek, Interval[]>();

  conflicts(section: Section): boolean {
    for (const m of section.meetings) {
      const list = this.byDay.get(m.day);
      if (!list || list.length === 0) continue;

      const start = timeToMinutes(m.start);
      const end = timeToMinutes(m.end);
      const idx = lowerBound(list, start);

      if (idx < list.length && rangesOverlap(start, end, list[idx].start, list[idx].end)) {
        return true;
      }
      if (idx > 0 && rangesOverlap(start, end, list[idx - 1].start, list[idx - 1].end)) {
        return true;
      }
    }
    return false;
  }

  add(section: Section): void {
    for (const m of section.meetings) {
      const interval = { start: timeToMinutes(m.start), end: timeToMinutes(m.end) };
      const list = this.byDay.get(m.day) ?? [];
      list.splice(lowerBound(list, interval.start), 0, interval);
      this.byDay.set(m.day, list);
    }
  }

  remove(section: Section): void {
    for (const m of section.meetings) {
      const list = this.byDay.get(m.day);
      if (!list) continue;
      const start = timeToMinutes(m.start);
      const end = timeToMinutes(m.end);
      const idx = list.findIndex((iv) => iv.start === start && iv.end === end);
      if (idx >= 0) list.splice(idx, 1);
    }
  }
}

// First index whose interval starts at or after `start`.
function lowerBound(list: Interval[], start: number): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].start < start) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
