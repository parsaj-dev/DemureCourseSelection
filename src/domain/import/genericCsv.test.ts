import { describe, it, expect } from 'vitest';
import { GENERIC_CSV_HEADER, parseGenericCsv } from './genericCsv';
import { loadSampleCourses } from './sample';

describe('parseGenericCsv', () => {
  it('groups rows into courses and sections with variable meeting counts', () => {
    const csv = [
      GENERIC_CSV_HEADER,
      'Intro to CS,CS 101,A01,Monday,09:00,10:00,In-person,Dr. Smith,Room 5',
      'Intro to CS,CS 101,A01,Wednesday,09:00,10:00,Online,Dr. Smith,',
      'Intro to CS,CS 101,A01,Friday,09:00,10:00,In-person,Dr. Smith,Room 5',
      'Intro to CS,CS 101,B01,Tuesday,13:00,14:00,In-person,Dr. Jones,Room 9',
    ].join('\n');

    const { courses, errors } = parseGenericCsv(csv);
    expect(errors).toEqual([]);
    expect(courses).toHaveLength(1);
    expect(courses[0].id).toBe('CS101');
    expect(courses[0].sections).toHaveLength(2);

    const a01 = courses[0].sections.find((s) => s.label === 'A01')!;
    expect(a01.meetings).toHaveLength(3);
    expect(a01.instructor).toBe('Dr. Smith');
    expect(a01.meetings[1]).toMatchObject({ day: 'Wednesday', delivery: 'Online' });
  });

  it('ignores comment lines starting with # anywhere in the file', () => {
    const csv = [
      '# AI-generated sample — provenance note',
      GENERIC_CSV_HEADER,
      '# --- Section group divider ---',
      'Intro to CS,CS 101,A01,Monday,09:00,10:00,In-person,Dr. Smith,Room 5',
      '   # indented comment with leading whitespace',
      'Intro to CS,CS 101,A01,Wednesday,09:00,10:00,Online,Dr. Smith,',
    ].join('\n');

    const { courses, errors } = parseGenericCsv(csv);
    expect(errors).toEqual([]);
    expect(courses).toHaveLength(1);
    expect(courses[0].sections[0].meetings).toHaveLength(2);
  });

  it('accepts delivery synonyms and mixed case days', () => {
    const csv = [
      GENERIC_CSV_HEADER,
      'Lab,BIO 200,A,monday,09:00,10:00,online,,',
      'Lab,BIO 200,A,FRIDAY,09:00,10:00,in person,,',
    ].join('\n');
    const { courses, errors } = parseGenericCsv(csv);
    expect(errors).toEqual([]);
    expect(courses[0].sections[0].meetings.map((m) => m.delivery)).toEqual(['Online', 'In-person']);
  });

  it('matches columns by name regardless of order and ignores extras', () => {
    const csv = [
      'Extra,Delivery,End,Start,Day,Section,Code,Course',
      'x,Online,10:00,09:00,Monday,A,CS 101,Intro',
    ].join('\n');
    const { courses, errors } = parseGenericCsv(csv);
    expect(errors).toEqual([]);
    expect(courses[0].sections[0].meetings[0]).toMatchObject({ start: '09:00', end: '10:00' });
  });

  it('reports a missing required column', () => {
    const result = parseGenericCsv('Course,Code,Section\nIntro,CS 101,A');
    expect(result.courses).toEqual([]);
    expect(result.errors[0]).toMatch(/Missing required column/);
  });

  it('reports an invalid time range', () => {
    const csv = [GENERIC_CSV_HEADER, 'Intro,CS 101,A,Monday,10:00,09:00,Online,,'].join('\n');
    const result = parseGenericCsv(csv);
    expect(result.errors.some((e) => e.includes('invalid time range'))).toBe(true);
  });
});

describe('loadSampleCourses', () => {
  it('parses the bundled sample without errors', () => {
    const courses = loadSampleCourses();
    expect(courses.length).toBeGreaterThanOrEqual(4);
    expect(courses.every((c) => c.sections.length >= 1)).toBe(true);
  });
});
