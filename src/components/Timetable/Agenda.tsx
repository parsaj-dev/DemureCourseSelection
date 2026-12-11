import { type CSSProperties } from 'react';
import { DAYS_OF_WEEK, type DayOfWeek, type Meeting } from '../../domain/types';
import { formatTime12h, timeToMinutes } from '../../domain/time';
import { formatDuration } from '../../lib/format';
import type { ScheduleEntry } from '../../scheduling/types';
import { courseColorVar } from '../../theme/courseColors';
import classes from './Agenda.module.css';

interface AgendaProps {
  entries: ScheduleEntry[];
  colors: Map<string, number>;
}

interface Item {
  entry: ScheduleEntry;
  meeting: Meeting;
}

// The same schedule as a day-by-day list. On a phone a seven-column grid cannot hold
// readable text, so the grid shows the shape of the week and this carries the details.
export function Agenda({ entries, colors }: AgendaProps) {
  const byDay = new Map<DayOfWeek, Item[]>();
  for (const entry of entries) {
    for (const meeting of entry.section.meetings) {
      const list = byDay.get(meeting.day) ?? [];
      list.push({ entry, meeting });
      byDay.set(meeting.day, list);
    }
  }

  return (
    <div className={classes.root}>
      {DAYS_OF_WEEK.filter((day) => byDay.has(day)).map((day) => {
        const items = byDay
          .get(day)!
          .sort((a, b) => timeToMinutes(a.meeting.start) - timeToMinutes(b.meeting.start));
        return (
          <section key={day} className={classes.day}>
            <h3 className={classes.dayName}>{day}</h3>
            <ol className={classes.list}>
              {items.map((item, index) => {
                const previous = items[index - 1];
                const gap = previous
                  ? timeToMinutes(item.meeting.start) - timeToMinutes(previous.meeting.end)
                  : 0;
                const where =
                  item.meeting.delivery === 'Online' ? 'Online' : (item.meeting.location ?? '');
                return (
                  <li key={`${item.entry.section.id}-${item.meeting.start}`}>
                    {gap > 0 && <div className={classes.gap}>{formatDuration(gap)} free</div>}
                    <div
                      className={classes.item}
                      style={
                        {
                          '--hue': courseColorVar(colors.get(item.entry.course.id) ?? 0),
                        } as CSSProperties
                      }
                    >
                      <div className={classes.time}>
                        <span>{formatTime12h(item.meeting.start)}</span>
                        <span>{formatTime12h(item.meeting.end)}</span>
                      </div>
                      <div className={classes.what}>
                        <span className={classes.code}>
                          {item.entry.course.code}
                          {item.entry.section.label ? ` · ${item.entry.section.label}` : ''}
                        </span>
                        <span className={classes.name}>{item.entry.course.name}</span>
                        {where && <span className={classes.where}>{where}</span>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

export default Agenda;
