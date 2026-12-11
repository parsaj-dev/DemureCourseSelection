import { rangesOverlap, timeToMinutes } from './time';
import { DAYS_OF_WEEK, type DayOfWeek, type Meeting, type Section } from './types';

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

// A meeting reduced to numbers: day as an index into DAYS_OF_WEEK, times in minutes.
export interface Slot {
  day: number;
  start: number;
  end: number;
}

export function toSlots(section: Section): Slot[] {
  return section.meetings.map((m) => ({
    day: DAYS_OF_WEEK.indexOf(m.day),
    start: timeToMinutes(m.start),
    end: timeToMinutes(m.end),
  }));
}

// Incremental, per-day index of booked intervals. The search adds and removes sections as it
// explores, and asks whether a candidate section conflicts. Each day's intervals are kept
// sorted and non-overlapping, so a conflict check only has to look at the two neighbors of
// the candidate's insertion point: an O(log n) binary search rather than a full scan.
//
// The search calls the *Slots methods with meetings it parsed once up front; the Section
// methods parse on every call and are there for one-off checks.
export class DayIntervalSet {
  private readonly byDay: Interval[][] = DAYS_OF_WEEK.map(() => []);
  // Booked class minutes per day, kept in step with byDay so idle time is cheap to read.
  private readonly minutes: number[] = DAYS_OF_WEEK.map(() => 0);

  conflicts(section: Section): boolean {
    return this.conflictsSlots(toSlots(section));
  }

  add(section: Section): void {
    this.addSlots(toSlots(section));
  }

  remove(section: Section): void {
    this.removeSlots(toSlots(section));
  }

  conflictsSlots(slots: Slot[]): boolean {
    for (const slot of slots) {
      const list = this.byDay[slot.day];
      if (list.length === 0) continue;
      const idx = lowerBound(list, slot.start);
      if (
        idx < list.length &&
        rangesOverlap(slot.start, slot.end, list[idx].start, list[idx].end)
      ) {
        return true;
      }
      if (idx > 0 && rangesOverlap(slot.start, slot.end, list[idx - 1].start, list[idx - 1].end)) {
        return true;
      }
    }
    return false;
  }

  addSlots(slots: Slot[]): void {
    for (const slot of slots) {
      const list = this.byDay[slot.day];
      list.splice(lowerBound(list, slot.start), 0, { start: slot.start, end: slot.end });
      this.minutes[slot.day] += slot.end - slot.start;
    }
  }

  removeSlots(slots: Slot[]): void {
    for (const slot of slots) {
      const list = this.byDay[slot.day];
      const idx = list.findIndex((iv) => iv.start === slot.start && iv.end === slot.end);
      if (idx >= 0) {
        list.splice(idx, 1);
        this.minutes[slot.day] -= slot.end - slot.start;
      }
    }
  }

  // Idle minutes between booked meetings, summed over the week: for each day, the stretch
  // from the first start to the last end, minus the time actually in class.
  idleMinutes(): number {
    let idle = 0;
    for (let day = 0; day < this.byDay.length; day++) {
      const list = this.byDay[day];
      if (list.length > 1) idle += list[list.length - 1].end - list[0].start - this.minutes[day];
    }
    return idle;
  }

  // Longest single gap between two consecutive booked meetings on any day.
  longestGapMinutes(): number {
    let longest = 0;
    for (const list of this.byDay) {
      for (let i = 1; i < list.length; i++) {
        longest = Math.max(longest, list[i].start - list[i - 1].end);
      }
    }
    return longest;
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
