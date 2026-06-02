// Export a schedule as an iCalendar (.ics) file so it can be imported into Google Calendar,
// Apple Calendar, Outlook, etc. Each meeting becomes a weekly-recurring event. Times are
// emitted as floating local time (no timezone), which calendar apps read in the user's own
// zone, and which avoids guessing the institution's timezone.

import type { ScheduleEntry } from '../scheduling/types';
import type { DayOfWeek } from '../domain/types';
import { DAYS_OF_WEEK } from '../domain/types';

// How many weeks the recurring events should span (a typical term).
const DEFAULT_WEEKS = 16;

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Concrete date of the given weekday within the current Monday-started week, at the given time.
function dateForDay(day: DayOfWeek, time: string): Date {
  const target = DAYS_OF_WEEK.indexOf(day); // 0 = Monday
  const now = new Date();
  const mondayBasedToday = (now.getDay() + 6) % 7; // JS getDay: 0 = Sunday
  const date = new Date(now);
  date.setDate(now.getDate() + (target - mondayBasedToday));
  const [hours, minutes] = time.split(':').map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function formatLocal(date: Date): string {
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}00`
  );
}

export function scheduleToIcs(entries: ScheduleEntry[], weeks = DEFAULT_WEEKS): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DemureCourseSelection//EN',
    'CALSCALE:GREGORIAN',
  ];

  const stamp = formatLocal(new Date());

  entries.forEach((entry) => {
    const label = entry.section.label ?? entry.section.registrationCode ?? entry.section.id;
    entry.section.meetings.forEach((meeting, index) => {
      const start = dateForDay(meeting.day, meeting.start);
      const end = dateForDay(meeting.day, meeting.end);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${entry.section.id}-${index}@demure-course-selection`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${formatLocal(start)}`,
        `DTEND:${formatLocal(end)}`,
        `RRULE:FREQ=WEEKLY;COUNT=${weeks}`,
        `SUMMARY:${escapeText(`${entry.course.code} ${label}`.trim())}`,
        `DESCRIPTION:${escapeText(`${entry.course.name} (${meeting.delivery})`)}`,
      );
      if (meeting.location) lines.push(`LOCATION:${escapeText(meeting.location)}`);
      lines.push('END:VEVENT');
    });
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
