import { useMemo } from 'react';
import { Button } from '@mantine/core';
import { IconStar, IconStarFilled } from '@tabler/icons-react';
import { routeHref } from '../../app/router';
import Facts from '../../components/Facts/Facts';
import { ExportMenu } from '../../components/ScheduleActions/ScheduleActions';
import Agenda from '../../components/Timetable/Agenda';
import Timetable from '../../components/Timetable/Timetable';
import { defaultFilters } from '../../scheduling/filters';
import { scoreSchedule } from '../../scheduling/scoring';
import { scheduleSignature, type ScoredSchedule } from '../../scheduling/types';
import { decodeSchedule } from '../../share/codec';
import { useScheduleStore } from '../../store/scheduleStore';
import { assignCourseColors } from '../../theme/courseColors';
import SectionList from '../Planner/SectionList';
import classes from './SharedView.module.css';

interface SharedViewProps {
  payload: string;
}

// A timetable opened from a share link. Everything shown is decoded from the URL itself.
function SharedView({ payload }: SharedViewProps) {
  const favorites = useScheduleStore((s) => s.favorites);
  const toggleFavorite = useScheduleStore((s) => s.toggleFavorite);

  const schedule = useMemo<ScoredSchedule | null>(() => {
    const entries = decodeSchedule(payload);
    if (!entries) return null;
    return { entries, courseCount: entries.length, ...scoreSchedule(entries, defaultFilters) };
  }, [payload]);

  if (!schedule) {
    return (
      <div className={classes.broken}>
        <h1>This link does not hold a timetable</h1>
        <p>
          It may have been cut off when it was copied. Ask for it again, or{' '}
          <a href={routeHref({ name: 'planner' })}>build your own</a>.
        </p>
      </div>
    );
  }

  const colors = assignCourseColors(schedule.entries.map((entry) => entry.course.id));
  const signature = scheduleSignature(schedule);
  const saved = favorites.some((favorite) => scheduleSignature(favorite) === signature);

  return (
    <div className={classes.root}>
      <div className={classes.head}>
        <div>
          <p className="eyebrow">Shared timetable</p>
          <h1>
            {schedule.entries.length} courses:{' '}
            {schedule.entries.map((entry) => entry.course.code).join(', ')}
          </h1>
        </div>
        <div className={classes.actions}>
          <Button
            size="xs"
            variant={saved ? 'light' : 'default'}
            leftSection={saved ? <IconStarFilled size={15} /> : <IconStar size={15} />}
            onClick={() => toggleFavorite(schedule)}
          >
            {saved ? 'Saved' : 'Save a copy'}
          </Button>
          <ExportMenu entries={schedule.entries} />
        </div>
      </div>

      <Facts entries={schedule.entries} />

      <div className={classes.wide}>
        <Timetable entries={schedule.entries} colors={colors} />
      </div>
      <div className={classes.narrow}>
        <Timetable entries={schedule.entries} colors={colors} compact />
        <Agenda entries={schedule.entries} colors={colors} />
      </div>

      <div className={`card ${classes.sections}`}>
        <h2>Sections</h2>
        <SectionList entries={schedule.entries} colors={colors} />
      </div>

      <p className={classes.foot}>
        Made with DemureCS. <a href={routeHref({ name: 'planner' })}>Plan your own term</a>
      </p>
    </div>
  );
}

export default SharedView;
