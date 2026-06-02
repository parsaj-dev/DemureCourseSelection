import type { DayOfWeek, Meeting, Section, SectionDelivery } from './types';

// Days a section actually meets on.
export function sectionDays(section: Section): Set<DayOfWeek> {
  const days = new Set<DayOfWeek>();
  for (const meeting of section.meetings) {
    days.add(meeting.day);
  }
  return days;
}

// Section-level delivery derived from its meetings: all online, all in person, a mix
// (Hybrid), or no scheduled meetings at all (None, e.g. a fully async section).
export function sectionDeliveryMode(section: Section): SectionDelivery {
  if (section.meetings.length === 0) return 'None';

  let hasOnline = false;
  let hasInPerson = false;
  for (const meeting of section.meetings) {
    if (meeting.delivery === 'Online') hasOnline = true;
    else hasInPerson = true;
  }

  if (hasOnline && hasInPerson) return 'Hybrid';
  return hasOnline ? 'Online' : 'In-person';
}

// All meetings across a set of sections, flattened. Handy for whole-schedule analysis.
export function allMeetings(sections: Section[]): Meeting[] {
  return sections.flatMap((section) => section.meetings);
}
