import { sectionsConflict } from '../domain/conflicts';
import type { Course, Section } from '../domain/types';
import { toCourseRef, type CourseRef } from './types';

// Pairs of courses that can never be taken together: every allowed section of one overlaps
// every allowed section of the other. Reported when the engine had to leave a course out,
// because it is the most common reason and the easiest one for a student to act on.
export function alwaysClashingPairs(
  courses: Array<{ course: Course; sections: Section[] }>,
): Array<[CourseRef, CourseRef]> {
  const pairs: Array<[CourseRef, CourseRef]> = [];
  for (let i = 0; i < courses.length; i++) {
    for (let j = i + 1; j < courses.length; j++) {
      const a = courses[i];
      const b = courses[j];
      const clash = a.sections.every((sa) => b.sections.every((sb) => sectionsConflict(sa, sb)));
      if (clash) pairs.push([toCourseRef(a.course), toCourseRef(b.course)]);
    }
  }
  return pairs.sort((x, y) => x[0].code.localeCompare(y[0].code));
}
