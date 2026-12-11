import { type CSSProperties } from 'react';
import { ActionIcon, CopyButton, Tooltip } from '@mantine/core';
import { IconCheck, IconCopy, IconPin, IconPinFilled } from '@tabler/icons-react';
import { summarizeMeetings } from '../../lib/format';
import type { ScheduleEntry } from '../../scheduling/types';
import { courseColorVar } from '../../theme/courseColors';
import classes from './SectionList.module.css';

interface SectionListProps {
  entries: ScheduleEntry[];
  colors: Map<string, number>;
  // Pinning is only offered in the planner, where there is a ranking to narrow.
  locks?: Record<string, string>;
  onTogglePin?: (courseId: string, sectionId: string) => void;
}

// The sections that make up a timetable, with what a student needs at registration time:
// the section, who teaches it, when it meets, and the code to type in.
function SectionList({ entries, colors, locks, onTogglePin }: SectionListProps) {
  return (
    <ul className={classes.list}>
      {entries.map((entry) => {
        const pinned = locks?.[entry.course.id] === entry.section.id;
        const code = entry.section.registrationCode;
        return (
          <li
            key={entry.course.id}
            className={classes.item}
            style={{ '--hue': courseColorVar(colors.get(entry.course.id) ?? 0) } as CSSProperties}
          >
            <div className={classes.main}>
              <div className={classes.course}>
                <span className={classes.code}>{entry.course.code}</span>
                {entry.section.label && <span className={classes.tag}>{entry.section.label}</span>}
                <span className={classes.name}>{entry.course.name}</span>
              </div>
              <div className={classes.when}>
                {summarizeMeetings(entry.section.meetings).map((line) => (
                  <span key={line}>{line}</span>
                ))}
                {entry.section.meetings.length === 0 && <span>No set meeting times</span>}
              </div>
              {entry.section.instructor && (
                <div className={classes.who}>{entry.section.instructor}</div>
              )}
            </div>
            <div className={classes.actions}>
              {code && (
                <CopyButton value={code} timeout={2000}>
                  {({ copied, copy }) => (
                    <Tooltip label={copied ? 'Copied' : `Copy code ${code}`}>
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        onClick={copy}
                        aria-label={`Copy registration code ${code}`}
                      >
                        {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                      </ActionIcon>
                    </Tooltip>
                  )}
                </CopyButton>
              )}
              {onTogglePin && (
                <Tooltip
                  label={
                    pinned ? 'Unpin this section' : 'Pin: keep this section in every timetable'
                  }
                >
                  <ActionIcon
                    variant={pinned ? 'light' : 'subtle'}
                    color={pinned ? undefined : 'gray'}
                    onClick={() => onTogglePin(entry.course.id, entry.section.id)}
                    aria-pressed={pinned}
                    aria-label={`Pin ${entry.course.code} ${entry.section.label ?? ''}`.trim()}
                  >
                    {pinned ? <IconPinFilled size={16} /> : <IconPin size={16} />}
                  </ActionIcon>
                </Tooltip>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default SectionList;
