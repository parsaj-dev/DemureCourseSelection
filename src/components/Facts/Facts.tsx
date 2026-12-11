import { formatTime12h } from '../../domain/time';
import { formatDuration, shortDay } from '../../lib/format';
import { scheduleFacts } from '../../scheduling/scoring';
import type { ScheduleEntry } from '../../scheduling/types';
import classes from './Facts.module.css';

interface FactsProps {
  entries: ScheduleEntry[];
  // Fewer cells, for cards and list rows.
  brief?: boolean;
}

// The plain numbers a student compares timetables by.
export function Facts({ entries, brief }: FactsProps) {
  const facts = scheduleFacts(entries);
  const cells: Array<{ label: string; value: string; note?: string }> = [
    {
      label: 'Days',
      value: String(facts.daysWithClasses),
      note: facts.days.map(shortDay).join(' '),
    },
    {
      label: 'Earliest to latest',
      value:
        facts.earliestStart && facts.latestEnd
          ? `${formatTime12h(facts.earliestStart)} to ${formatTime12h(facts.latestEnd)}`
          : 'No set times',
    },
    {
      label: 'Waiting between classes',
      value: facts.idleMinutes === 0 ? 'None' : formatDuration(facts.idleMinutes),
      note: facts.idleMinutes === 0 ? undefined : 'a week',
    },
  ];
  if (!brief) {
    cells.push(
      { label: 'In class', value: formatDuration(facts.classMinutes), note: 'a week' },
      { label: 'Online', value: `${facts.onlineMeetings} of ${facts.meetings}`, note: 'meetings' },
    );
  }

  return (
    <dl className={classes.root} data-brief={brief || undefined}>
      {cells.map((cell) => (
        <div key={cell.label} className={classes.cell}>
          <dt>{cell.label}</dt>
          <dd>
            <span className="tabular">{cell.value}</span>
            {cell.note && <span className={classes.note}>{cell.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default Facts;
