// Core domain model for the schedule builder. Kept deliberately school-agnostic:
// the SAIT-specific shape (exactly two meetings, 5-digit CRN, 3-digit code) lives in the
// import adapters, not here. A Course has Sections, a Section has zero or more weekly
// Meetings, and the scheduler picks at most one Section per Course.

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

// Weekday subset, used wherever weekends are not relevant (days off, compactness, etc.).
export const WEEKDAYS = DAYS_OF_WEEK.slice(0, 5) as readonly DayOfWeek[];

// How a single meeting is delivered. A section that mixes these is "Hybrid" at the section
// level (see sectionDeliveryMode), but an individual meeting is one or the other.
export type MeetingDelivery = 'In-person' | 'Online';

// Section-level delivery, derived from a section's meetings.
export type SectionDelivery = 'In-person' | 'Online' | 'Hybrid' | 'None';

// A recurring weekly meeting. Times are 24-hour "HH:MM" strings in local time.
export interface Meeting {
  day: DayOfWeek;
  start: string;
  end: string;
  delivery: MeetingDelivery;
  location?: string;
}

// One scheduleable offering of a course (a lecture/lab section, etc.).
export interface Section {
  // Stable identifier, unique across the whole dataset. For SAIT this is the CRN.
  id: string;
  // Human-facing registration code shown to the user (CRN, class number). Often equals id.
  registrationCode?: string;
  // Optional short label such as "A01" or "Lecture 1".
  label?: string;
  instructor?: string;
  meetings: Meeting[];
}

// A course the student may want, holding all of its selectable sections.
export interface Course {
  // Stable identifier, unique across the dataset (e.g. "CPRG305").
  id: string;
  // Display code such as "CPRG 305". Subject/number are kept separately when known.
  code: string;
  subject?: string;
  number?: string;
  name: string;
  credits?: number;
  term?: string;
  sections: Section[];
}
