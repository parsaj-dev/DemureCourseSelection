import { describe, it, expect } from 'vitest';
import { scheduleToIcs } from './ics';
import { scheduleToCsv, scheduleCrns } from './schedule';
import type { ScheduleEntry } from '../scheduling/types';

const entries: ScheduleEntry[] = [
  {
    course: { id: 'CS101', code: 'CS 101', name: 'Intro, to CS' },
    section: {
      id: 'A01',
      registrationCode: '30001',
      label: 'A01',
      instructor: 'Dr. Smith',
      meetings: [
        { day: 'Monday', start: '09:00', end: '10:00', delivery: 'In-person', location: 'Room 5' },
        { day: 'Wednesday', start: '09:00', end: '10:00', delivery: 'Online' },
      ],
    },
  },
  {
    course: { id: 'MATH110', code: 'MATH 110', name: 'Calculus' },
    section: {
      id: 'B',
      registrationCode: '30010',
      label: 'B',
      meetings: [{ day: 'Tuesday', start: '11:00', end: '12:30', delivery: 'In-person' }],
    },
  },
];

describe('scheduleToIcs', () => {
  it('emits a VEVENT per meeting with weekly recurrence', () => {
    const ics = scheduleToIcs(entries);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe(3);
    expect(ics).toContain('RRULE:FREQ=WEEKLY;COUNT=16');
    expect(ics).toContain('LOCATION:Room 5');
  });

  it('escapes commas in text fields', () => {
    const ics = scheduleToIcs(entries);
    expect(ics).toContain('Intro\\, to CS');
  });
});

describe('scheduleToCsv', () => {
  it('writes one row per meeting and quotes risky fields', () => {
    const csv = scheduleToCsv(entries).split('\n');
    expect(csv[0]).toContain('Course,Code,Section');
    expect(csv).toHaveLength(4); // header + 3 meetings
    expect(csv[1]).toContain('"Intro, to CS"');
  });
});

describe('scheduleCrns', () => {
  it('returns the registration codes in order', () => {
    expect(scheduleCrns(entries)).toEqual(['30001', '30010']);
  });
});
