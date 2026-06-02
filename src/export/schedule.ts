// Plain-text exports of a schedule: a CSV of the chosen sections and the list of
// registration codes (CRNs) for quick copy-paste into a registration system.

import type { ScheduleEntry } from '../scheduling/types';

function csvField(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function scheduleToCsv(entries: ScheduleEntry[]): string {
  const header = 'Course,Code,Section,Day,Start,End,Delivery,Instructor,Location,CRN';
  const rows = [header];

  for (const entry of entries) {
    const label = entry.section.label ?? '';
    const crn = entry.section.registrationCode ?? '';
    const instructor = entry.section.instructor ?? '';
    for (const meeting of entry.section.meetings) {
      rows.push(
        [
          entry.course.name,
          entry.course.code,
          label,
          meeting.day,
          meeting.start,
          meeting.end,
          meeting.delivery,
          instructor,
          meeting.location ?? '',
          crn,
        ]
          .map(csvField)
          .join(','),
      );
    }
  }

  return rows.join('\n');
}

// Distinct registration codes in the schedule, in entry order.
export function scheduleCrns(entries: ScheduleEntry[]): string[] {
  const seen = new Set<string>();
  const codes: string[] = [];
  for (const entry of entries) {
    const crn = entry.section.registrationCode;
    if (crn && !seen.has(crn)) {
      seen.add(crn);
      codes.push(crn);
    }
  }
  return codes;
}
