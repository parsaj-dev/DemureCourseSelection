import { IconInfoCircle } from '@tabler/icons-react';
import { explainEmpty, explainUnplaceable } from '../../scheduling/explain';
import type { ScheduleFilters } from '../../scheduling/filters';
import type { GenerateResult, ScoredSchedule } from '../../scheduling/types';
import classes from './Diagnosis.module.css';

interface DiagnosisProps {
  result: GenerateResult;
  filters: ScheduleFilters;
  // The schedule on screen, to name the courses this particular one leaves out.
  schedule?: ScoredSchedule;
  // Render without the callout frame (used inside the "nothing fits" card).
  bare?: boolean;
}

// Says why some requested courses are missing, in terms the student can act on. Renders
// nothing when every requested course is in the timetable.
function Diagnosis({ result, filters, schedule, bare }: DiagnosisProps) {
  const blocked = new Set(result.unplaceable.map((item) => item.course.id));
  const included = new Set(schedule?.entries.map((entry) => entry.course.id));
  const leftOut = schedule
    ? result.requested.filter((course) => !included.has(course.id) && !blocked.has(course.id))
    : [];
  const empty = result.schedules.length === 0;

  if (!empty && result.unplaceable.length === 0 && leftOut.length === 0) return null;

  return (
    <div className={classes.root} data-bare={bare || undefined} role="status">
      {!bare && <IconInfoCircle size={18} className={classes.icon} aria-hidden="true" />}
      <div className={classes.body}>
        {empty && <p>{explainEmpty(result, filters)}</p>}

        {leftOut.length > 0 && (
          <p>
            No timetable fits all {result.requested.length - result.unplaceable.length} courses at
            once. This one leaves out{' '}
            <strong>{leftOut.map((course) => course.code).join(', ')}</strong>; page through the
            ranking for versions that drop a different course.
          </p>
        )}

        {result.alwaysClash.length > 0 && (
          <ul>
            {result.alwaysClash.map(([a, b]) => (
              <li key={`${a.id}-${b.id}`}>
                <strong>{a.code}</strong> and <strong>{b.code}</strong> overlap in every combination
                of their sections.
              </li>
            ))}
          </ul>
        )}

        {result.unplaceable.length > 0 && (
          <ul>
            {result.unplaceable.map((item) => (
              <li key={item.course.id}>
                <strong>{item.course.code}</strong> {explainUnplaceable(item, filters)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default Diagnosis;
