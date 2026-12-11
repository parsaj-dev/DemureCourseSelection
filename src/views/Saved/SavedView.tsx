import { Button } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';
import { routeHref } from '../../app/router';
import Facts from '../../components/Facts/Facts';
import { ExportMenu, ShareButton } from '../../components/ScheduleActions/ScheduleActions';
import Timetable from '../../components/Timetable/Timetable';
import { plural } from '../../lib/format';
import { scheduleSignature } from '../../scheduling/types';
import { useScheduleStore } from '../../store/scheduleStore';
import { assignCourseColors } from '../../theme/courseColors';
import classes from './SavedView.module.css';

// Timetables the student starred, side by side as small grids so they can be compared.
function SavedView() {
  const favorites = useScheduleStore((s) => s.favorites);
  const removeFavorite = useScheduleStore((s) => s.removeFavorite);

  if (favorites.length === 0) {
    return (
      <div className={classes.empty}>
        <h1>Nothing saved yet</h1>
        <p>
          Press Save on a timetable in the <a href={routeHref({ name: 'planner' })}>planner</a> and
          it is kept here, on this device, so you can compare your shortlist.
        </p>
      </div>
    );
  }

  return (
    <div className={classes.root}>
      <div className={classes.head}>
        <h1>Saved</h1>
        <p>{plural(favorites.length, 'saved timetable')}, newest first. Kept on this device.</p>
      </div>
      <div className={classes.grid}>
        {favorites.map((schedule) => {
          const signature = scheduleSignature(schedule);
          const colors = assignCourseColors(schedule.entries.map((entry) => entry.course.id));
          return (
            <article key={signature} className={`card ${classes.card}`}>
              <Timetable entries={schedule.entries} colors={colors} compact />
              <Facts entries={schedule.entries} brief />
              <p className={classes.courses}>
                {schedule.entries
                  .map((entry) =>
                    [entry.course.code, entry.section.label].filter(Boolean).join(' '),
                  )
                  .join(' · ')}
              </p>
              <div className={classes.actions}>
                <ShareButton entries={schedule.entries} />
                <ExportMenu entries={schedule.entries} />
                <Button
                  size="xs"
                  variant="subtle"
                  color="red"
                  leftSection={<IconTrash size={15} />}
                  onClick={() => removeFavorite(signature)}
                >
                  Remove
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default SavedView;
