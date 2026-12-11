import { describe, expect, it } from 'vitest';
import type { ScheduleEntry } from '../scheduling/types';
import { decodeSchedule, encodeSchedule } from './codec';

const entries: ScheduleEntry[] = [
  {
    course: { id: 'CPRG216', code: 'CPRG 216', name: 'Object-Oriented Programming 2' },
    section: {
      id: 'CPRG216__A01',
      label: 'A01',
      registrationCode: '30922',
      instructor: 'Zoë Müller',
      meetings: [
        { day: 'Monday', start: '08:00', end: '09:30', delivery: 'In-person', location: 'MC230' },
        { day: 'Friday', start: '13:00', end: '14:30', delivery: 'Online' },
      ],
    },
  },
  {
    course: { id: 'MATH238', code: 'MATH 238', name: 'Discrete Mathematics' },
    section: { id: 'MATH238__C01', meetings: [] },
  },
];

describe('share link codec', () => {
  it('round-trips a schedule, including non-ASCII text', () => {
    const decoded = decodeSchedule(encodeSchedule(entries));
    expect(decoded).not.toBeNull();
    expect(decoded!.map((entry) => entry.course)).toEqual(entries.map((entry) => entry.course));
    expect(decoded![0].section.meetings).toEqual(entries[0].section.meetings);
    expect(decoded![0].section.instructor).toBe('Zoë Müller');
    expect(decoded![0].section.registrationCode).toBe('30922');
    expect(decoded![1].section.meetings).toEqual([]);
  });

  it('produces a URL-safe payload', () => {
    expect(encodeSchedule(entries)).toMatch(/^1\.[A-Za-z0-9_-]+$/);
  });

  it('rejects anything that is not a well-formed payload', () => {
    const good = encodeSchedule(entries);
    expect(decodeSchedule('')).toBeNull();
    expect(decodeSchedule('garbage')).toBeNull();
    expect(decodeSchedule(`2.${good.slice(2)}`)).toBeNull();
    expect(decodeSchedule(good.slice(0, 40))).toBeNull();
    expect(decodeSchedule(`1.${btoa(JSON.stringify([['X', 'Y']]))}`)).toBeNull();
    // An end time before the start time.
    const bad = btoa(JSON.stringify([['X 1', 'X', '', '', '', [[0, 600, 540, 0, '']]]]));
    expect(decodeSchedule(`1.${bad}`)).toBeNull();
    // A day index that does not exist.
    const badDay = btoa(JSON.stringify([['X 1', 'X', '', '', '', [[9, 540, 600, 0, '']]]]));
    expect(decodeSchedule(`1.${badDay}`)).toBeNull();
  });
});
