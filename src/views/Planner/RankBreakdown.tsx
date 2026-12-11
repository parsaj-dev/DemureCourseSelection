import { routeHref } from '../../app/router';
import { explainScore } from '../../scheduling/explain';
import type { ScheduleFilters } from '../../scheduling/filters';
import type { ScoredSchedule } from '../../scheduling/types';
import classes from './RankBreakdown.module.css';

interface RankBreakdownProps {
  schedule: ScoredSchedule;
  filters: ScheduleFilters;
  rank?: number;
}

// Shows what the score is made of: each criterion with its plain-language reading, its own
// grade as a bar, and how much of the total it carries.
function RankBreakdown({ schedule, filters, rank }: RankBreakdownProps) {
  const rows = explainScore(schedule.entries, schedule.breakdown, filters);

  return (
    <div className={`card ${classes.root}`}>
      <div className={classes.head}>
        <h2 className={classes.title}>{rank ? `Why it ranks #${rank}` : 'Score'}</h2>
        <div className={classes.score}>
          <span className="tabular">{Math.round(schedule.score)}</span>
          <span className={classes.outOf}>/ 100</span>
        </div>
      </div>
      <ul className={classes.rows}>
        {rows.map((row) => (
          <li key={row.criterion} className={classes.row}>
            <div className={classes.rowHead}>
              <span className={classes.label}>{row.label}</span>
              <span className={classes.weight}>{row.weight}% of the score</span>
            </div>
            <div
              className={classes.bar}
              role="meter"
              aria-label={row.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(row.value * 100)}
            >
              <span style={{ width: `${Math.max(2, row.value * 100)}%` }} />
            </div>
            <span className={classes.detail}>{row.detail}</span>
          </li>
        ))}
      </ul>
      <p className={classes.foot}>
        Set a preference to add it to the score.{' '}
        <a href={routeHref({ name: 'about' })}>How ranking works</a>
      </p>
    </div>
  );
}

export default RankBreakdown;
