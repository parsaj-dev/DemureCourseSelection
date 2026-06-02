import type { Course, Section } from '../domain/types';

// A schedule pairs each chosen section with the course it satisfies, so the UI can label
// and color it without carrying the full Course around.
export interface CourseRef {
  id: string;
  code: string;
  name: string;
}

export interface ScheduleEntry {
  course: CourseRef;
  section: Section;
}

export interface Schedule {
  entries: ScheduleEntry[];
  courseCount: number;
}

export interface GenerateResult {
  schedules: Schedule[];
  stats: {
    total: number;
    courseIds: string[];
  };
}

export function toCourseRef(course: Course): CourseRef {
  return { id: course.id, code: course.code, name: course.name };
}
