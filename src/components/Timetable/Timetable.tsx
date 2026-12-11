import { useMemo, useState, type CSSProperties } from 'react';
import type { DayOfWeek } from '../../domain/types';
import { formatTime12h, minutesToTime, timeToMinutes } from '../../domain/time';
import { formatHour, formatTimeRangeShort, shortDay } from '../../lib/format';
import type { ScheduleEntry } from '../../scheduling/types';
import { courseColorVar } from '../../theme/courseColors';
import { timeWindow, visibleDays, type TimeWindow } from './frame';
import classes from './Timetable.module.css';

interface TimetableProps {
  entries: ScheduleEntry[];
  colors: Map<string, number>;
  window?: TimeWindow;
  days?: DayOfWeek[];
  // Small version for cards and phones: shorter hours, course code only.
  compact?: boolean;
  label?: string;
}

interface Block {
  key: string;
  courseId: string;
  code: string;
  name: string;
  detail: string;
  time: string;
  fullTime: string;
  online: boolean;
  top: number;
  height: number;
  minutes: number;
  color: number;
}

// A weekly timetable: one column per day, one block per meeting, placed by its start time
// and sized by its length. Schedules from the engine never overlap, so blocks need no
// side-by-side layout.
export function Timetable({ entries, colors, window, days, compact, label }: TimetableProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const range = window ?? timeWindow([entries]);
  const columns = days ?? visibleDays([entries]);
  const totalMinutes = range.end - range.start;

  const hours = useMemo(() => {
    const list: number[] = [];
    for (let minute = range.start; minute < range.end; minute += 60) list.push(minute);
    return list;
  }, [range.start, range.end]);

  const blocksByDay = useMemo(() => {
    const byDay = new Map<DayOfWeek, Block[]>();
    for (const entry of entries) {
      entry.section.meetings.forEach((meeting, index) => {
        const start = timeToMinutes(meeting.start);
        const end = timeToMinutes(meeting.end);
        const list = byDay.get(meeting.day) ?? [];
        list.push({
          key: `${entry.section.id}-${index}`,
          courseId: entry.course.id,
          code: entry.course.code,
          name: entry.course.name,
          detail: [entry.section.label, meeting.delivery === 'Online' ? 'Online' : meeting.location]
            .filter(Boolean)
            .join(' · '),
          time: formatTimeRangeShort(meeting.start, meeting.end),
          fullTime: `${formatTime12h(meeting.start)} to ${formatTime12h(meeting.end)}`,
          online: meeting.delivery === 'Online',
          top: ((start - range.start) / totalMinutes) * 100,
          height: ((end - start) / totalMinutes) * 100,
          minutes: end - start,
          color: colors.get(entry.course.id) ?? 0,
        });
        byDay.set(meeting.day, list);
      });
    }
    return byDay;
  }, [entries, colors, range.start, totalMinutes]);

  const style = { '--hours': hours.length, '--days': columns.length } as CSSProperties;

  return (
    <div
      className={classes.root}
      data-compact={compact || undefined}
      style={style}
      role="img"
      aria-label={label ?? 'Weekly timetable'}
    >
      <div className={classes.head}>
        <div />
        {columns.map((day) => (
          <div key={day} className={classes.day}>
            {shortDay(day)}
          </div>
        ))}
      </div>
      <div className={classes.body}>
        <div className={classes.gutter}>
          {hours.map((minute) => (
            <div key={minute} className={classes.hour}>
              <span>{formatHour(minutesToTime(minute))}</span>
            </div>
          ))}
        </div>
        {columns.map((day) => (
          <div key={day} className={classes.column}>
            {(blocksByDay.get(day) ?? []).map((block) => (
              <div
                key={block.key}
                className={classes.block}
                data-online={block.online || undefined}
                data-short={block.minutes < 75 || undefined}
                data-dim={(hovered !== null && hovered !== block.courseId) || undefined}
                style={
                  {
                    top: `${block.top}%`,
                    height: `${block.height}%`,
                    '--hue': courseColorVar(block.color),
                  } as CSSProperties
                }
                title={`${block.code} ${block.name}\n${block.fullTime}${block.detail ? `\n${block.detail}` : ''}`}
                onMouseEnter={() => setHovered(block.courseId)}
                onMouseLeave={() => setHovered(null)}
              >
                <span className={classes.code}>{block.code}</span>
                {!compact && <span className={classes.time}>{block.time}</span>}
                {!compact && block.detail && <span className={classes.detail}>{block.detail}</span>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Timetable;
