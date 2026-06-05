import { useMemo, useRef } from 'react';
import { useDisclosure } from '@mantine/hooks';
import { toPng } from 'html-to-image';
import { Calendar, dayjsLocalizer } from 'react-big-calendar';
import dayjs from 'dayjs';
import updateLocale from 'dayjs/plugin/updateLocale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Stack, Group, Button, Text, Alert, Badge, useMantineColorScheme } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconChevronLeft,
  IconChevronRight,
  IconCheck,
  IconStar,
  IconStarFilled,
  IconLock,
  IconLockOpen,
  IconList,
} from '@tabler/icons-react';
import { useScheduleStore } from '../../store/scheduleStore';
import { formatTime12h } from '../../domain/time';
import { DAYS_OF_WEEK, type MeetingDelivery } from '../../domain/types';
import { softQualityPercent } from '../../scheduling/scoring';
import { scheduleSignature } from '../../scheduling/types';
import { ExportMenu } from '../Schedule/ExportMenu';
import { ScheduleListDrawer } from '../Schedule/ScheduleListDrawer';
import { courseColors, nord } from '../../theme/nord';

// Start weeks on Monday so the weekday columns read left to right as expected.
dayjs.extend(updateLocale);
dayjs.updateLocale('en', { weekStart: 1 });

const localizer = dayjsLocalizer(dayjs);

interface CourseEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  registrationCode: string;
  delivery: MeetingDelivery;
  colorIndex: number;
}

function createDateForTime(day: string, time: string): Date {
  const dayIndex = DAYS_OF_WEEK.indexOf(day as (typeof DAYS_OF_WEEK)[number]);
  const [hours, minutes] = time.split(':').map(Number);
  return dayjs()
    .startOf('week')
    .add(dayIndex, 'day')
    .hour(hours)
    .minute(minutes)
    .second(0)
    .millisecond(0)
    .toDate();
}

function CalendarView() {
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';

  const result = useScheduleStore((s) => s.result);
  const currentIndex = useScheduleStore((s) => s.currentIndex);
  const goNext = useScheduleStore((s) => s.goNext);
  const goPrev = useScheduleStore((s) => s.goPrev);
  const locks = useScheduleStore((s) => s.locks);
  const toggleLock = useScheduleStore((s) => s.toggleLock);
  const favorites = useScheduleStore((s) => s.favorites);
  const toggleFavorite = useScheduleStore((s) => s.toggleFavorite);
  const [listOpened, listHandlers] = useDisclosure(false);
  const calendarRef = useRef<HTMLDivElement>(null);

  const saveImage = () => {
    if (!calendarRef.current) return;
    toPng(calendarRef.current, { backgroundColor: isDark ? nord.night0 : nord.snow2 })
      .then((dataUrl) => {
        const anchor = document.createElement('a');
        anchor.href = dataUrl;
        anchor.download = 'schedule.png';
        anchor.click();
      })
      .catch(() =>
        notifications.show({
          title: 'Export failed',
          message: 'Could not render image',
          color: 'red',
        }),
      );
  };

  const total = result?.schedules.length ?? 0;
  const schedule = result?.schedules[currentIndex] ?? null;
  const isSaved = schedule
    ? favorites.some((f) => scheduleSignature(f) === scheduleSignature(schedule))
    : false;

  const handleEventClick = (event: CourseEvent) => {
    navigator.clipboard
      .writeText(event.registrationCode)
      .then(() =>
        notifications.show({
          title: 'CRN Copied',
          message: `CRN ${event.registrationCode} copied`,
          color: 'green',
          icon: <IconCheck size="1.1rem" />,
          withBorder: true,
          autoClose: 2000,
        }),
      )
      .catch(() => notifications.show({ title: 'Failed to copy', message: 'CRN', color: 'red' }));
  };

  const events = useMemo<CourseEvent[]>(() => {
    if (!schedule) return [];

    const colorByCourse = new Map<string, number>();
    let nextColor = 0;

    return schedule.entries.flatMap((entry) => {
      if (!colorByCourse.has(entry.course.id)) {
        colorByCourse.set(entry.course.id, nextColor++);
      }
      const colorIndex = colorByCourse.get(entry.course.id)!;
      const code = entry.section.registrationCode ?? entry.section.id;

      return entry.section.meetings.map((meeting, index) => {
        const timeRange = `${formatTime12h(meeting.start)} - ${formatTime12h(meeting.end)}`;
        return {
          id: `${entry.section.id}-${index}`,
          title: `${entry.course.name}\n${entry.course.code}\n${timeRange}\n${meeting.delivery} | CRN: ${code}`,
          start: createDateForTime(meeting.day, meeting.start),
          end: createDateForTime(meeting.day, meeting.end),
          registrationCode: code,
          delivery: meeting.delivery,
          colorIndex,
        };
      });
    });
  }, [schedule]);

  const eventStyleGetter = (event: CourseEvent): { style: React.CSSProperties } => ({
    style: {
      backgroundColor: courseColors[event.colorIndex % courseColors.length],
      border: 'none',
      borderRadius: '4px',
      color: nord.night0,
      fontSize: '0.875rem',
      opacity: event.delivery === 'Online' ? 0.75 : 1,
      whiteSpace: 'pre-wrap',
      padding: '4px 8px',
      lineHeight: 1.4,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
    },
  });

  if (!schedule) {
    return (
      <Alert color="blue" title="No schedules yet">
        Head to the <strong>1. Set up</strong> tab, add some course data (or load the sample), pick
        your courses, and hit <strong>Generate</strong>. Your ranked schedules will appear here.
      </Alert>
    );
  }

  const border = isDark ? nord.night3 : nord.snow0;
  const surface = isDark ? nord.night0 : nord.snow2;
  const header = isDark ? nord.night1 : nord.snow1;
  const text = isDark ? nord.snow2 : nord.night0;

  const calendarThemeStyle = `
    .rbc-toolbar { display: none; }
    .rbc-header {
      background-color: ${header};
      color: ${text};
      padding: 8px;
      border: 0 !important;
    }
    .rbc-header + .rbc-header { border-left: 1px solid ${border} !important; }
    .rbc-time-header { background-color: ${header}; border: 0 !important; }
    .rbc-time-header.rbc-overflowing { margin-right: 0; }
    .rbc-time-header-content { border: 0 !important; background-color: ${header} !important; }
    .rbc-off-range { display: none; }
    .rbc-time-content { background-color: ${surface}; border: 0 !important; }
    .rbc-time-content > * + * > * { border-left: 1px solid ${border} !important; }
    .rbc-time-gutter { background-color: ${header}; color: ${text}; }
    .rbc-current-time-indicator { display: none; }
    .rbc-time-slot { color: ${text}; }
    .rbc-label { color: ${text}; }
    .rbc-today { background-color: transparent !important; }
    .rbc-time-view {
      background-color: ${surface};
      border: 1px solid ${border} !important;
      min-height: 0;
    }
    .rbc-day-slot .rbc-time-slot {
      background-color: ${surface};
      border-top: 1px solid ${border};
    }
    .rbc-time-view .rbc-row { background-color: ${header}; }
    .rbc-timeslot-group { border-bottom: 1px solid ${border}; }
    .rbc-time-gutter .rbc-timeslot-group { border-bottom: 1px solid ${border}; }
    .rbc-time-view .rbc-time-gutter { border-right: 1px solid ${border}; }
    .rbc-time-header-gutter { border: 0 !important; background-color: ${header} !important; }
    .rbc-events-container { cursor: pointer; }
    .rbc-event { transition: filter 0.2s ease; }
    .rbc-event:hover { opacity: 0.9; transform: scale(1.01); }
  `;

  return (
    <Stack gap="md">
      <ScheduleListDrawer
        opened={listOpened}
        onClose={listHandlers.close}
        accent={isDark ? nord.frost1 : nord.frost3}
      />
      <Group justify="space-between" align="center">
        <Group>
          <Button
            leftSection={<IconChevronLeft size={14} />}
            onClick={goPrev}
            disabled={currentIndex === 0}
            variant="light"
            color={isDark ? nord.frost1 : nord.frost3}
            w="7rem"
          >
            Previous
          </Button>
          <Button
            rightSection={<IconChevronRight size={14} />}
            onClick={goNext}
            disabled={currentIndex >= total - 1}
            variant="light"
            color={isDark ? nord.frost1 : nord.frost3}
            w="7rem"
          >
            Next
          </Button>
          <Button
            leftSection={<IconList size={14} />}
            onClick={listHandlers.open}
            variant="subtle"
            color={isDark ? nord.frost1 : nord.frost3}
          >
            Browse all
          </Button>
          <Text size="sm" c="dimmed">
            Schedule {currentIndex + 1} of {total}, best first
          </Text>
        </Group>
        <Group gap="xs">
          {currentIndex === 0 && (
            <Badge
              variant="light"
              color={isDark ? nord.yellow : nord.frost3}
              leftSection={<IconStar size={12} />}
            >
              Best match
            </Badge>
          )}
          <Badge variant="light" color={isDark ? nord.frost1 : nord.frost3}>
            {softQualityPercent(schedule.breakdown)}% match
          </Badge>
          <Text size="sm" fw={500}>
            {schedule.courseCount} courses
          </Text>
          <Button
            size="xs"
            variant={isSaved ? 'filled' : 'light'}
            color={isDark ? nord.yellow : nord.frost3}
            leftSection={isSaved ? <IconStarFilled size={14} /> : <IconStar size={14} />}
            onClick={() => toggleFavorite(schedule)}
          >
            {isSaved ? 'Saved' : 'Save'}
          </Button>
          <ExportMenu
            entries={schedule.entries}
            color={isDark ? nord.frost1 : nord.frost3}
            onSaveImage={saveImage}
          />
        </Group>
      </Group>

      <Group gap="xs" align="center">
        <Text size="xs" c="dimmed">
          Pin a section to keep it while re-ranking:
        </Text>
        {schedule.entries.map((entry) => {
          const locked = locks[entry.course.id] === entry.section.id;
          const label = entry.section.label ?? entry.section.registrationCode ?? '';
          return (
            <Button
              key={entry.course.id}
              size="compact-xs"
              variant={locked ? 'filled' : 'light'}
              color={isDark ? nord.frost1 : nord.frost3}
              leftSection={locked ? <IconLock size={12} /> : <IconLockOpen size={12} />}
              onClick={() => toggleLock(entry.course.id, entry.section.id)}
            >
              {entry.course.code} {label}
            </Button>
          );
        })}
      </Group>

      <style>{calendarThemeStyle}</style>
      <div ref={calendarRef} style={{ height: '700px' }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          views={['week']}
          defaultView="week"
          min={new Date(0, 0, 0, 8, 0, 0)}
          max={new Date(0, 0, 0, 21, 0, 0)}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={handleEventClick}
          formats={{
            eventTimeRangeFormat: () => '',
            dayHeaderFormat: (date: Date) => dayjs(date).format('dddd'),
          }}
          toolbar={false}
        />
      </div>
    </Stack>
  );
}

export default CalendarView;
