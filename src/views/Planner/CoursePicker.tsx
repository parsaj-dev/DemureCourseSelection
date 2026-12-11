import { type CSSProperties } from 'react';
import { Button, Checkbox, Tooltip } from '@mantine/core';
import { IconAlertTriangle, IconDatabaseEdit, IconPin } from '@tabler/icons-react';
import { plural } from '../../lib/format';
import { useCourseColors } from '../../store/selectors';
import { useScheduleStore } from '../../store/scheduleStore';
import { courseColorVar } from '../../theme/courseColors';
import classes from './CoursePicker.module.css';

interface CoursePickerProps {
  onEditData: () => void;
}

function CoursePicker({ onEditData }: CoursePickerProps) {
  const courses = useScheduleStore((s) => s.courses);
  const selected = useScheduleStore((s) => s.selectedCourseIds);
  const toggleCourse = useScheduleStore((s) => s.toggleCourse);
  const setSelectedCourses = useScheduleStore((s) => s.setSelectedCourses);
  const locks = useScheduleStore((s) => s.locks);
  const unplaceable = useScheduleStore((s) => s.result?.unplaceable);
  const colors = useCourseColors();

  const blocked = new Set((unplaceable ?? []).map((item) => item.course.id));
  const allSelected = selected.size === courses.length;

  return (
    <div className={`card ${classes.root}`}>
      <div className={classes.head}>
        <h2 className={classes.title}>Courses</h2>
        <span className={classes.count}>
          {selected.size} of {courses.length} picked
        </span>
      </div>

      <ul className={classes.list}>
        {courses.map((course) => {
          const isBlocked = selected.has(course.id) && blocked.has(course.id);
          return (
            <li key={course.id}>
              <Checkbox
                classNames={{
                  root: classes.row,
                  body: classes.rowBody,
                  labelWrapper: classes.grow,
                }}
                checked={selected.has(course.id)}
                onChange={() => toggleCourse(course.id)}
                label={
                  <span className={classes.label}>
                    <span
                      className={classes.swatch}
                      style={
                        { '--hue': courseColorVar(colors.get(course.id) ?? 0) } as CSSProperties
                      }
                    />
                    <span className={classes.text}>
                      <span className={classes.code}>{course.code}</span>
                      <span className={classes.name}>{course.name}</span>
                    </span>
                    <span className={classes.meta}>
                      {locks[course.id] && (
                        <Tooltip label="A section is pinned">
                          <IconPin size={14} aria-label="A section is pinned" />
                        </Tooltip>
                      )}
                      {isBlocked ? (
                        <Tooltip label="No section passes your limits">
                          <IconAlertTriangle
                            size={15}
                            className={classes.warn}
                            aria-label="No section passes your limits"
                          />
                        </Tooltip>
                      ) : (
                        <span>{plural(course.sections.length, 'section')}</span>
                      )}
                    </span>
                  </span>
                }
              />
            </li>
          );
        })}
      </ul>

      <div className={classes.foot}>
        <Button
          variant="subtle"
          size="compact-sm"
          onClick={() => setSelectedCourses(allSelected ? [] : courses.map((c) => c.id))}
        >
          {allSelected ? 'Clear all' : 'Pick all'}
        </Button>
        <Button
          variant="default"
          size="compact-sm"
          leftSection={<IconDatabaseEdit size={15} />}
          onClick={onEditData}
        >
          Course data
        </Button>
      </div>
    </div>
  );
}

export default CoursePicker;
