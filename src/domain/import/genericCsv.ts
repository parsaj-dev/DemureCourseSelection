// Flexible, school-agnostic CSV importer. Unlike the SAIT preset it does not assume a fixed
// number of meetings or a particular code format: data is given one row per meeting, and
// rows are grouped into sections and courses. Columns are matched by header name, so order
// is flexible and unknown columns are ignored.
//
//   Course,Code,Section,Day,Start,End,Delivery,Instructor,Location
//   Intro to CS,CS 101,A01,Monday,09:00,10:00,In-person,Dr. Smith,Room 5
//   Intro to CS,CS 101,A01,Wednesday,09:00,10:00,Online,Dr. Smith,
//
// Course + Section together identify a section; Code identifies the course.
//
// Lines whose first cell begins with '#' are treated as comments and ignored, so a file can
// carry a provenance note or section dividers without breaking the import.

import type { Course, DayOfWeek, MeetingDelivery, Section } from '../types';
import { DAYS_OF_WEEK } from '../types';
import { isValidTime, timeToMinutes } from '../time';
import { parseCsvRows } from './csv';

export interface GenericCsvResult {
  courses: Course[];
  errors: string[];
}

const REQUIRED_COLUMNS = ['course', 'code', 'section', 'day', 'start', 'end', 'delivery'] as const;

export const GENERIC_CSV_HEADER = 'Course,Code,Section,Day,Start,End,Delivery,Instructor,Location';

const DAY_LOOKUP = new Map<string, DayOfWeek>(DAYS_OF_WEEK.map((d) => [d.toLowerCase(), d]));

function parseDelivery(value: string): MeetingDelivery | null {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  if (normalized === 'online') return 'Online';
  if (normalized === 'in-person' || normalized === 'inperson' || normalized === 'f2f') {
    return 'In-person';
  }
  return null;
}

// A row is a comment when its first cell (ignoring surrounding whitespace) starts with '#'.
function isCommentRow(row: string[]): boolean {
  return row[0]?.trim().startsWith('#') ?? false;
}

export function parseGenericCsv(text: string): GenericCsvResult {
  const rows = parseCsvRows(text).filter((r) => !isCommentRow(r));
  if (rows.length < 2) {
    return { courses: [], errors: ['CSV needs a header row and at least one data row'] };
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col: Record<string, number> = {};
  for (const name of REQUIRED_COLUMNS) {
    const at = header.indexOf(name);
    if (at === -1) return { courses: [], errors: [`Missing required column: ${name}`] };
    col[name] = at;
  }
  const instructorAt = header.indexOf('instructor');
  const locationAt = header.indexOf('location');

  const errors: string[] = [];
  const coursesById = new Map<string, Course>();
  const sectionsByKey = new Map<string, Section>();

  for (let i = 1; i < rows.length; i++) {
    const lineNumber = i + 1;
    const fields = rows[i].map((f) => f.trim());

    const courseName = fields[col.course];
    const code = fields[col.code];
    const sectionLabel = fields[col.section];
    const dayRaw = fields[col.day];
    const start = fields[col.start];
    const end = fields[col.end];
    const deliveryRaw = fields[col.delivery];

    if (!courseName || !code || !sectionLabel) {
      errors.push(`Line ${lineNumber}: missing course, code, or section`);
      continue;
    }

    const day = DAY_LOOKUP.get(dayRaw.toLowerCase());
    if (!day) {
      errors.push(`Line ${lineNumber}: invalid day ${dayRaw}`);
      continue;
    }
    if (!isValidTime(start) || !isValidTime(end) || timeToMinutes(end) <= timeToMinutes(start)) {
      errors.push(`Line ${lineNumber}: invalid time range ${start}-${end}`);
      continue;
    }
    const delivery = parseDelivery(deliveryRaw);
    if (!delivery) {
      errors.push(`Line ${lineNumber}: invalid delivery ${deliveryRaw}`);
      continue;
    }

    const courseId = code.replace(/\s+/g, '').toUpperCase();
    const sectionKey = `${courseId}__${sectionLabel}`;
    const instructor = instructorAt >= 0 ? fields[instructorAt] || undefined : undefined;
    const location = locationAt >= 0 ? fields[locationAt] || undefined : undefined;

    let course = coursesById.get(courseId);
    if (!course) {
      course = { id: courseId, code, name: courseName, sections: [] };
      coursesById.set(courseId, course);
    }

    let section = sectionsByKey.get(sectionKey);
    if (!section) {
      section = {
        id: sectionKey,
        registrationCode: sectionLabel,
        label: sectionLabel,
        instructor,
        meetings: [],
      };
      sectionsByKey.set(sectionKey, section);
      course.sections.push(section);
    }

    section.meetings.push({ day, start, end, delivery, location });
  }

  if (errors.length > 0) {
    return { courses: [], errors };
  }
  return { courses: [...coursesById.values()], errors: [] };
}
