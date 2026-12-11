// Courses are told apart by hue. The hues live in CSS (styles/tokens.css) so they can
// differ between light and dark; here a course only gets an index into that list.

export const COURSE_COLOR_COUNT = 8;

// Stable color per course for one view: the order the ids are given in decides the hue, so
// the same course keeps its color while paging through ranked schedules.
export function assignCourseColors(courseIds: string[]): Map<string, number> {
  const colors = new Map<string, number>();
  for (const id of courseIds) {
    if (!colors.has(id)) colors.set(id, colors.size % COURSE_COLOR_COUNT);
  }
  return colors;
}

export function courseColorVar(index: number): string {
  return `var(--course-${index % COURSE_COLOR_COUNT})`;
}
