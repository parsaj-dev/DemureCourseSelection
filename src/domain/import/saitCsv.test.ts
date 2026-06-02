import { describe, it, expect } from 'vitest';
import { parseSaitCsv } from './saitCsv';

const HEADER =
  'CourseName,Subject,CourseCode,FirstMeetingDay,FirstMeetingTime,FirstMeetingType,SecondMeetingDay,SecondMeetingTime,SecondMeetingType,CRN';

const row = (crn: string, code = '305') =>
  `Software Testing,CPRG,${code},Monday,13:00-14:50,Online,Thursday,13:00-14:50,In-person,${crn}`;

describe('parseSaitCsv', () => {
  it('groups sections under their course', () => {
    const csv = [HEADER, row('30922'), row('30923')].join('\n');
    const result = parseSaitCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.courses).toHaveLength(1);
    const course = result.courses[0];
    expect(course.id).toBe('CPRG305');
    expect(course.code).toBe('CPRG 305');
    expect(course.sections).toHaveLength(2);
    expect(course.sections[0].meetings).toHaveLength(2);
    expect(course.sections[0].meetings[0]).toMatchObject({
      day: 'Monday',
      start: '13:00',
      end: '14:50',
      delivery: 'Online',
    });
  });

  it('keeps distinct courses separate', () => {
    const csv = [
      HEADER,
      row('30922', '305'),
      `Networks,CPRG,${'250'},Tuesday,09:00-10:50,In-person,Friday,09:00-10:50,In-person,30940`,
    ].join('\n');
    const result = parseSaitCsv(csv);
    expect(result.courses.map((c) => c.id).sort()).toEqual(['CPRG250', 'CPRG305']);
  });

  it('rejects a bad header', () => {
    const result = parseSaitCsv('nope\nfoo');
    expect(result.courses).toEqual([]);
    expect(result.errors).toContain('Invalid CSV header format');
  });

  it('reports duplicate CRNs and returns no courses', () => {
    const csv = [HEADER, row('30922'), row('30922')].join('\n');
    const result = parseSaitCsv(csv);
    expect(result.courses).toEqual([]);
    expect(result.errors.some((e) => e.includes('duplicate CRN'))).toBe(true);
  });

  it('rejects an inverted time range', () => {
    const csv = [
      HEADER,
      'Software Testing,CPRG,305,Monday,14:50-13:00,Online,Thursday,13:00-14:50,In-person,30922',
    ].join('\n');
    const result = parseSaitCsv(csv);
    expect(result.errors.some((e) => e.includes('invalid meeting time'))).toBe(true);
  });
});
