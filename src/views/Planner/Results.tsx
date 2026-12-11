import { useEffect, useMemo, useRef } from 'react';
import { ActionIcon, Button } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconChevronLeft,
  IconChevronRight,
  IconListNumbers,
  IconStar,
  IconStarFilled,
} from '@tabler/icons-react';
import { toPng } from 'html-to-image';
import Agenda from '../../components/Timetable/Agenda';
import { timeWindow, visibleDays } from '../../components/Timetable/frame';
import Timetable from '../../components/Timetable/Timetable';
import Facts from '../../components/Facts/Facts';
import { ExportMenu, ShareButton } from '../../components/ScheduleActions/ScheduleActions';
import { formatCount } from '../../lib/format';
import { scheduleSignature } from '../../scheduling/types';
import { useCourseColors } from '../../store/selectors';
import { useScheduleStore } from '../../store/scheduleStore';
import Diagnosis from './Diagnosis';
import RankBreakdown from './RankBreakdown';
import RankList from './RankList';
import SectionList from './SectionList';
import classes from './Results.module.css';

interface ResultsProps {
  // On phones, jumps to the setup pane.
  onEditSetup: () => void;
}

function Results({ onEditSetup }: ResultsProps) {
  const result = useScheduleStore((s) => s.result);
  const searchMs = useScheduleStore((s) => s.searchMs);
  const currentIndex = useScheduleStore((s) => s.currentIndex);
  const filters = useScheduleStore((s) => s.filters);
  const locks = useScheduleStore((s) => s.locks);
  const favorites = useScheduleStore((s) => s.favorites);
  const goNext = useScheduleStore((s) => s.goNext);
  const goPrev = useScheduleStore((s) => s.goPrev);
  const toggleLock = useScheduleStore((s) => s.toggleLock);
  const toggleFavorite = useScheduleStore((s) => s.toggleFavorite);
  const colors = useCourseColors();
  const [listOpened, list] = useDisclosure(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const schedules = result?.schedules;
  // One window and one set of day columns for the whole ranking, so the grid does not
  // jump around while paging through it.
  const frame = useMemo(() => {
    const all = (schedules ?? []).map((s) => s.entries);
    return { window: timeWindow(all), days: visibleDays(all) };
  }, [schedules]);

  // Left and right arrows page through the ranking, unless the user is typing somewhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [role="radiogroup"], [contenteditable]')) {
        return;
      }
      if (event.key === 'ArrowRight') goNext();
      if (event.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  if (!result) {
    return (
      <div className={`card ${classes.empty}`}>
        <h2>Pick at least one course</h2>
        <p>Tick the courses you need this term and the timetables appear here.</p>
        <Button className={classes.setupLink} variant="default" onClick={onEditSetup}>
          Choose courses
        </Button>
      </div>
    );
  }

  const total = result.schedules.length;
  const schedule = result.schedules[currentIndex];

  if (!schedule) {
    return (
      <div className={classes.root}>
        <div className={`card ${classes.empty}`}>
          <h2>No timetable fits</h2>
          <Diagnosis result={result} filters={filters} bare />
          <Button className={classes.setupLink} variant="default" onClick={onEditSetup}>
            Change courses or limits
          </Button>
        </div>
      </div>
    );
  }

  const signature = scheduleSignature(schedule);
  const saved = favorites.some((favorite) => scheduleSignature(favorite) === signature);
  const pinCount = Object.keys(locks).length;
  const { stats } = result;

  const saveImage = () => {
    if (!gridRef.current) return;
    const background = getComputedStyle(document.body).backgroundColor;
    void toPng(gridRef.current, { backgroundColor: background, pixelRatio: 2 }).then((url) => {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'timetable.png';
      anchor.click();
    });
  };

  return (
    <div className={classes.root}>
      <div className={classes.bar}>
        <div className={classes.pager}>
          <ActionIcon
            variant="default"
            size="lg"
            onClick={goPrev}
            disabled={currentIndex === 0}
            aria-label="Previous timetable"
          >
            <IconChevronLeft size={18} />
          </ActionIcon>
          <div className={classes.position} aria-live="polite">
            <span className={classes.rank}>#{currentIndex + 1}</span>
            <span className={classes.of}>of {total}</span>
          </div>
          <ActionIcon
            variant="default"
            size="lg"
            onClick={goNext}
            disabled={currentIndex >= total - 1}
            aria-label="Next timetable"
          >
            <IconChevronRight size={18} />
          </ActionIcon>
          <Button
            size="xs"
            variant="subtle"
            leftSection={<IconListNumbers size={16} />}
            onClick={list.open}
          >
            All ranked
          </Button>
        </div>
        <div className={classes.actions}>
          <Button
            size="xs"
            variant={saved ? 'light' : 'default'}
            leftSection={saved ? <IconStarFilled size={15} /> : <IconStar size={15} />}
            onClick={() => toggleFavorite(schedule)}
            aria-pressed={saved}
          >
            {saved ? 'Saved' : 'Save'}
          </Button>
          <ShareButton entries={schedule.entries} />
          <ExportMenu entries={schedule.entries} onSaveImage={saveImage} />
        </div>
      </div>

      <Facts entries={schedule.entries} />

      <Diagnosis result={result} filters={filters} schedule={schedule} />

      <div ref={gridRef} className={classes.wide}>
        <Timetable
          entries={schedule.entries}
          colors={colors}
          window={frame.window}
          days={frame.days}
          label={`Timetable ${currentIndex + 1} of ${total}`}
        />
      </div>
      <div className={classes.narrow}>
        <Timetable
          entries={schedule.entries}
          colors={colors}
          window={frame.window}
          days={frame.days}
          compact
        />
        <Agenda entries={schedule.entries} colors={colors} />
      </div>

      <div className={classes.lower}>
        <div className={`card ${classes.sections}`}>
          <div className={classes.sectionsHead}>
            <h2>Sections</h2>
            {pinCount > 0 && (
              <Button
                variant="subtle"
                size="compact-sm"
                onClick={() => useScheduleStore.getState().clearLocks()}
              >
                Unpin all ({pinCount})
              </Button>
            )}
          </div>
          <SectionList
            entries={schedule.entries}
            colors={colors}
            locks={locks}
            onTogglePin={toggleLock}
          />
        </div>
        <RankBreakdown schedule={schedule} filters={filters} rank={currentIndex + 1} />
      </div>

      <p className={classes.stats}>
        {formatCount(stats.combinations)} possible combinations. Visited {formatCount(stats.nodes)}{' '}
        search nodes, cut {formatCount(stats.pruned)} branches that could not reach the top {total},
        scored {formatCount(stats.evaluated)} timetables in{' '}
        {searchMs < 10 ? searchMs.toFixed(1) : Math.round(searchMs)} ms on this device.
        {stats.truncated &&
          ' The search hit its budget and stopped early, so better timetables may exist. Pin a section to narrow it.'}
      </p>

      <RankList opened={listOpened} onClose={list.close} />
    </div>
  );
}

export default Results;
