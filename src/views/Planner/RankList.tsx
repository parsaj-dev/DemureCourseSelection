import { Drawer } from '@mantine/core';
import { formatTime12h } from '../../domain/time';
import { formatDuration, plural } from '../../lib/format';
import { scheduleFacts } from '../../scheduling/scoring';
import { scheduleSignature } from '../../scheduling/types';
import { useScheduleStore } from '../../store/scheduleStore';
import classes from './RankList.module.css';

interface RankListProps {
  opened: boolean;
  onClose: () => void;
}

// The whole ranking as a list, for jumping straight to a schedule instead of paging.
function RankList({ opened, onClose }: RankListProps) {
  const schedules = useScheduleStore((s) => s.result?.schedules ?? []);
  const currentIndex = useScheduleStore((s) => s.currentIndex);
  const setIndex = useScheduleStore((s) => s.setIndex);

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="md"
      title={`All ${plural(schedules.length, 'timetable')}, best first`}
    >
      <ol className={classes.list}>
        {schedules.map((schedule, index) => {
          const facts = scheduleFacts(schedule.entries);
          return (
            <li key={scheduleSignature(schedule)}>
              <button
                type="button"
                className={classes.item}
                aria-current={index === currentIndex ? 'true' : undefined}
                onClick={() => {
                  setIndex(index);
                  onClose();
                }}
              >
                <span className={classes.rank}>#{index + 1}</span>
                <span className={classes.text}>
                  <span className={classes.main}>
                    {plural(facts.daysWithClasses, 'day')}
                    {facts.earliestStart && facts.latestEnd
                      ? `, ${formatTime12h(facts.earliestStart)} to ${formatTime12h(facts.latestEnd)}`
                      : ''}
                  </span>
                  <span className={classes.sub}>
                    {facts.idleMinutes === 0
                      ? 'No waiting between classes'
                      : `${formatDuration(facts.idleMinutes)} waiting`}
                  </span>
                </span>
                <span className={classes.score}>{Math.round(schedule.score)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </Drawer>
  );
}

export default RankList;
