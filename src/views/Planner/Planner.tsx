import { useState } from 'react';
import { SegmentedControl } from '@mantine/core';
import { useScheduleStore } from '../../store/scheduleStore';
import { loadSampleCourses } from '../../domain/import/sample';
import DataDialog from '../../components/DataDialog/DataDialog';
import Landing from '../Landing/Landing';
import CoursePicker from './CoursePicker';
import FiltersPanel from './FiltersPanel';
import Results from './Results';
import classes from './Planner.module.css';

type Pane = 'setup' | 'results';

// The main screen. With no course data it is the landing page; with data it is the
// planner: courses, limits and preferences on one side, the live ranking on the other.
function Planner() {
  const hasCourses = useScheduleStore((s) => s.courses.length > 0);
  const loadCourses = useScheduleStore((s) => s.loadCourses);
  const total = useScheduleStore((s) => s.result?.schedules.length ?? 0);
  const [dataOpened, setDataOpened] = useState(false);
  // Phones show one pane at a time; wider screens show both and ignore this.
  const [pane, setPane] = useState<Pane>('results');

  const dialog = <DataDialog opened={dataOpened} onClose={() => setDataOpened(false)} />;

  if (!hasCourses) {
    return (
      <>
        <Landing
          onSample={() => loadCourses(loadSampleCourses())}
          onOwnData={() => setDataOpened(true)}
        />
        {dialog}
      </>
    );
  }

  return (
    <div className={classes.layout} data-pane={pane}>
      <div className={classes.switch}>
        <SegmentedControl
          fullWidth
          value={pane}
          onChange={(value) => setPane(value as Pane)}
          data={[
            { value: 'setup', label: 'Courses and limits' },
            { value: 'results', label: `Timetables (${total})` },
          ]}
        />
      </div>
      <aside className={classes.setup} aria-label="Courses, limits and preferences">
        <CoursePicker onEditData={() => setDataOpened(true)} />
        <FiltersPanel />
      </aside>
      <section className={classes.results} aria-label="Ranked timetables">
        <Results onEditSetup={() => setPane('setup')} />
      </section>
      {dialog}
    </div>
  );
}

export default Planner;
