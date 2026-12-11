import { useMemo } from 'react';
import { Button } from '@mantine/core';
import { IconArrowRight } from '@tabler/icons-react';
import Timetable from '../../components/Timetable/Timetable';
import { loadSampleCourses } from '../../domain/import/sample';
import { formatCount } from '../../lib/format';
import { generateSchedules } from '../../scheduling/engine';
import { defaultFilters } from '../../scheduling/filters';
import { assignCourseColors } from '../../theme/courseColors';
import classes from './Landing.module.css';

interface LandingProps {
  onSample: () => void;
  onOwnData: () => void;
}

const STEPS = [
  {
    title: 'Bring the sections',
    text: 'Upload a CSV, paste rows, or type sections in. One row per class meeting.',
  },
  {
    title: 'Say what must hold',
    text: 'No class before 10, Fridays free, an instructor to avoid. Limits are never broken.',
  },
  {
    title: 'Read the ranking',
    text: 'Every week that fits, best first, with the reason each one ranks where it does.',
  },
];

// First screen for a visitor with no data. The timetable shown is not a picture: it is the
// engine's top result for the bundled sample term, computed on load.
function Landing({ onSample, onOwnData }: LandingProps) {
  const preview = useMemo(() => {
    const courses = loadSampleCourses();
    const ids = new Set(courses.map((course) => course.id));
    const result = generateSchedules(courses, ids, defaultFilters);
    return {
      result,
      colors: assignCourseColors(courses.map((course) => course.id)),
      courseCount: courses.length,
    };
  }, []);
  const best = preview.result.schedules[0];

  return (
    <div className={classes.root}>
      <section className={classes.hero}>
        <div className={classes.copy}>
          <p className="eyebrow">Course timetable planner</p>
          <h1 className={classes.title}>Every timetable that fits, best one first.</h1>
          <p className={classes.lede}>
            Registration opens, each course has five sections, and half of them overlap. DemureCS
            takes the sections your school offers, finds every combination with no time conflict,
            and ranks them: fewer days on campus, less waiting between classes, and whatever limits
            you set.
          </p>
          <div className={classes.cta}>
            <Button size="md" rightSection={<IconArrowRight size={18} />} onClick={onSample}>
              Try the sample term
            </Button>
            <Button size="md" variant="default" onClick={onOwnData}>
              Add my own courses
            </Button>
          </div>
          <p className={classes.fine}>
            Free, no account. It runs in your browser and nothing is uploaded.
          </p>
        </div>

        {best && (
          <figure className={classes.preview}>
            <Timetable
              entries={best.entries}
              colors={preview.colors}
              label="The top-ranked timetable for the sample term"
            />
            <figcaption>
              Live result: the sample term has {formatCount(preview.result.stats.combinations)} ways
              to pick one section for each of its {preview.courseCount} courses. This is the one
              that ranks first.
            </figcaption>
          </figure>
        )}
      </section>

      <ol className={classes.steps}>
        {STEPS.map((step, index) => (
          <li key={step.title} className={classes.step}>
            <span className={classes.number}>{index + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default Landing;
