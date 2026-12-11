import { useMemo } from 'react';
import { REPO_URL } from '../../app/links';
import { loadSampleCourses } from '../../domain/import/sample';
import { formatCount } from '../../lib/format';
import { DEFAULT_MAX_NODES, DEFAULT_TOP_K, generateSchedules } from '../../scheduling/engine';
import { defaultFilters } from '../../scheduling/filters';
import { SCORE_WEIGHTS } from '../../scheduling/scoring';
import classes from './AboutView.module.css';

// Runs the sample term twice, with and without pruning, and times it. The figures on this
// page are measured on the visitor's own device when the page opens.
function measure() {
  const courses = loadSampleCourses();
  const ids = new Set(courses.map((course) => course.id));
  const time = (noPruning: boolean) => {
    const startedAt = performance.now();
    const result = generateSchedules(courses, ids, defaultFilters, { noPruning });
    return { stats: result.stats, ms: performance.now() - startedAt };
  };
  return {
    courses: courses.length,
    sections: courses.reduce((sum, course) => sum + course.sections.length, 0),
    pruned: time(false),
    full: time(true),
  };
}

function AboutView() {
  const run = useMemo(measure, []);
  const ms = (value: number) => (value < 10 ? value.toFixed(1) : String(Math.round(value)));

  return (
    <article className={classes.root}>
      <header>
        <p className="eyebrow">How it works</p>
        <h1>A search problem with a student-sized answer</h1>
        <p className={classes.lede}>
          Picking one section for each course is a combinatorial search: six courses with five
          sections each is 15,625 possible weeks, and most of them have a time conflict. DemureCS
          finds the ones that do not and puts them in order. All of it runs in this browser tab;
          there is no server.
        </p>
      </header>

      <section>
        <h2>The search</h2>
        <ol className={classes.steps}>
          <li>
            <strong>Limits first.</strong> A limit such as "no class before 10" can be judged one
            section at a time, so those sections are removed before the search starts. A course left
            with no sections is reported with the limit that removed them.
          </li>
          <li>
            <strong>Most constrained course first.</strong> Courses with the fewest remaining
            sections are placed first, so dead ends turn up near the top of the search tree.
          </li>
          <li>
            <strong>Depth-first search with conflict checks.</strong> Each step books one section.
            Booked meetings are kept sorted per day, so asking "does this section overlap anything?"
            is a binary search, not a scan.
          </li>
          <li>
            <strong>Branch and bound.</strong> Only the best {DEFAULT_TOP_K} timetables are kept, in
            a min-heap. For a half-built timetable the engine works out the best score it could
            still reach; if that cannot beat the worst one kept, the whole branch is skipped.
          </li>
          <li>
            <strong>As many courses as will fit.</strong> If no timetable holds every course, the
            search runs again allowing one course to be left out, then two. The result is always the
            largest set of courses that fits, and it says which pairs always clash.
          </li>
        </ol>
      </section>

      <section>
        <h2>The score</h2>
        <p>
          Each timetable gets a score out of 100: a weighted mean of the criteria below. The two
          preference criteria only count once you state a preference, so "no preference" never hands
          out free points. Equal scores are ordered by section id, so the same input always gives
          the same ranking.
        </p>
        <table className={classes.table}>
          <thead>
            <tr>
              <th>Criterion</th>
              <th>Weight</th>
              <th>Best when</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Days with classes</td>
              <td>{SCORE_WEIGHTS.days}</td>
              <td>Classes fall on fewer days of the week</td>
            </tr>
            <tr>
              <td>Spacing</td>
              <td>{SCORE_WEIGHTS.spacing}</td>
              <td>Less waiting between classes, or more 30 to 120 minute breaks if you ask</td>
            </tr>
            <tr>
              <td>Time of day</td>
              <td>{SCORE_WEIGHTS.timeOfDay}</td>
              <td>More meetings start in your preferred part of the day</td>
            </tr>
            <tr>
              <td>Delivery</td>
              <td>{SCORE_WEIGHTS.delivery}</td>
              <td>More meetings are online, or in person, as you prefer</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Measured on your device, just now</h2>
        <p>
          The sample term ({run.courses} courses, {run.sections} sections,{' '}
          {formatCount(run.pruned.stats.combinations)} combinations) was searched twice when this
          page opened.
        </p>
        <table className={classes.table}>
          <thead>
            <tr>
              <th />
              <th>Nodes visited</th>
              <th>Timetables scored</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>With branch and bound</td>
              <td>{formatCount(run.pruned.stats.nodes)}</td>
              <td>{formatCount(run.pruned.stats.evaluated)}</td>
              <td>{ms(run.pruned.ms)} ms</td>
            </tr>
            <tr>
              <td>Without (every valid timetable)</td>
              <td>{formatCount(run.full.stats.nodes)}</td>
              <td>{formatCount(run.full.stats.evaluated)}</td>
              <td>{ms(run.full.ms)} ms</td>
            </tr>
          </tbody>
        </table>
        <p>
          Both runs return the same top {DEFAULT_TOP_K}; a test in the repository checks that on
          every change. The repository also has a benchmark over larger made-up terms.
        </p>
      </section>

      <section>
        <h2>What it does not do</h2>
        <ul className={classes.limits}>
          <li>
            It does not fetch course offerings from any school. You bring them as a CSV, as pasted
            rows, or typed in. The sample term is fictional.
          </li>
          <li>It does not know about seats, waitlists, prerequisites or campus travel time.</li>
          <li>
            A course is one choice of section. A lecture with a separate lab is entered as two
            courses.
          </li>
          <li>
            The search stops after {formatCount(DEFAULT_MAX_NODES)} nodes and says so. Past that
            size the ranking shown is the best found, not a guaranteed best.
          </li>
          <li>Data stays in this browser's storage. There are no accounts and no sync.</li>
        </ul>
      </section>

      <p className={classes.foot}>
        The code, tests and a longer write-up are on{' '}
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>
        .
      </p>
    </article>
  );
}

export default AboutView;
