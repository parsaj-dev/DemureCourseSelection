import { describe, it, expect } from 'vitest';
import { exportCoursesToJson, importCoursesFromJson } from './json';
import { loadSampleCourses } from './sample';

describe('JSON import/export', () => {
  it('round-trips the sample dataset', () => {
    const courses = loadSampleCourses();
    const json = exportCoursesToJson(courses);
    const result = importCoursesFromJson(json);
    expect(result.errors).toEqual([]);
    expect(result.courses).toEqual(courses);
  });

  it('accepts a bare array of courses', () => {
    const courses = loadSampleCourses().slice(0, 1);
    const result = importCoursesFromJson(JSON.stringify(courses));
    expect(result.errors).toEqual([]);
    expect(result.courses).toHaveLength(1);
  });

  it('rejects invalid JSON', () => {
    expect(importCoursesFromJson('{ not json').errors[0]).toMatch(/not valid JSON/);
  });

  it('rejects a payload without a courses array', () => {
    expect(importCoursesFromJson('{"foo":1}').errors[0]).toMatch(/Expected a "courses" array/);
  });

  it('reports a malformed meeting and imports nothing', () => {
    const bad = {
      courses: [
        {
          id: 'A',
          code: 'A 1',
          name: 'Alpha',
          sections: [
            {
              id: 'A1',
              meetings: [{ day: 'Funday', start: '09:00', end: '10:00', delivery: 'Online' }],
            },
          ],
        },
      ],
    };
    const result = importCoursesFromJson(JSON.stringify(bad));
    expect(result.courses).toEqual([]);
    expect(result.errors.some((e) => e.includes('invalid day'))).toBe(true);
  });
});
