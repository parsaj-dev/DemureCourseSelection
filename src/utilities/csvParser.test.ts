import { describe, it, expect } from 'vitest';
import { hasTimeConflict, parseCourseCsv, type CourseSection } from './csvParser';

const section = (crn: string, meetings: CourseSection['meetings']): CourseSection => ({
  courseName: 'Test Course',
  subject: 'TEST',
  courseCode: '101',
  crn,
  meetings,
});

describe('hasTimeConflict', () => {
  it('flags two sections that overlap on the same day', () => {
    const a = section('10001', [
      { day: 'Monday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
      { day: 'Wednesday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
    ]);
    const b = section('10002', [
      { day: 'Monday', time: { startTime: '10:00', endTime: '11:30' }, type: 'In-person' },
      { day: 'Thursday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
    ]);
    expect(hasTimeConflict(a, b)).toBe(true);
  });

  it('treats back-to-back meetings as non-conflicting', () => {
    const a = section('10001', [
      { day: 'Monday', time: { startTime: '09:00', endTime: '10:00' }, type: 'In-person' },
      { day: 'Wednesday', time: { startTime: '09:00', endTime: '10:00' }, type: 'In-person' },
    ]);
    const b = section('10002', [
      { day: 'Monday', time: { startTime: '10:00', endTime: '11:00' }, type: 'In-person' },
      { day: 'Wednesday', time: { startTime: '10:00', endTime: '11:00' }, type: 'In-person' },
    ]);
    expect(hasTimeConflict(a, b)).toBe(false);
  });

  it('ignores overlaps that fall on different days', () => {
    const a = section('10001', [
      { day: 'Monday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
      { day: 'Wednesday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
    ]);
    const b = section('10002', [
      { day: 'Tuesday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
      { day: 'Thursday', time: { startTime: '09:00', endTime: '10:30' }, type: 'In-person' },
    ]);
    expect(hasTimeConflict(a, b)).toBe(false);
  });
});

describe('parseCourseCsv', () => {
  const header =
    'CourseName,Subject,CourseCode,FirstMeetingDay,FirstMeetingTime,FirstMeetingType,SecondMeetingDay,SecondMeetingTime,SecondMeetingType,CRN';

  it('parses a valid row into a course section', () => {
    const csv = `${header}\nSoftware Testing,CPRG,305,Monday,13:00-14:50,Online,Thursday,13:00-14:50,In-person,30922`;
    const result = parseCourseCsv(csv);
    expect(result.isValid).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0].crn).toBe('30922');
  });

  it('rejects a malformed header', () => {
    const result = parseCourseCsv('not,a,valid,header\nfoo');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Invalid CSV header format');
  });

  it('reports duplicate CRNs', () => {
    const row =
      'Software Testing,CPRG,305,Monday,13:00-14:50,Online,Thursday,13:00-14:50,In-person,30922';
    const result = parseCourseCsv(`${header}\n${row}\n${row}`);
    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.includes('Duplicate CRN'))).toBe(true);
  });
});
