import { useMemo } from 'react';
import { assignCourseColors } from '../theme/courseColors';
import { useScheduleStore } from './scheduleStore';

// One hue per course in the loaded dataset, fixed by dataset order, so a course keeps its
// color across the picker, the timetable and the section list.
export function useCourseColors(): Map<string, number> {
  const courses = useScheduleStore((s) => s.courses);
  return useMemo(() => assignCourseColors(courses.map((course) => course.id)), [courses]);
}
