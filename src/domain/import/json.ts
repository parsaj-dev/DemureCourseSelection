// JSON import/export of a whole dataset. Export is the obvious mirror of the in-memory model;
// import validates the shape defensively so a hand-edited or foreign file cannot put malformed
// courses into the app.

import type { Course, Meeting, Section } from '../types';
import { DAYS_OF_WEEK } from '../types';
import { isValidTime } from '../time';

export interface JsonResult {
  courses: Course[];
  errors: string[];
}

export function exportCoursesToJson(courses: Course[]): string {
  return JSON.stringify({ version: 1, courses }, null, 2);
}

const DAY_SET = new Set<string>(DAYS_OF_WEEK);

function validateMeeting(meeting: unknown, where: string, errors: string[]): Meeting | null {
  if (typeof meeting !== 'object' || meeting === null) {
    errors.push(`${where}: meeting is not an object`);
    return null;
  }
  const m = meeting as Record<string, unknown>;
  if (typeof m.day !== 'string' || !DAY_SET.has(m.day)) {
    errors.push(`${where}: invalid day`);
    return null;
  }
  if (
    typeof m.start !== 'string' ||
    typeof m.end !== 'string' ||
    !isValidTime(m.start) ||
    !isValidTime(m.end)
  ) {
    errors.push(`${where}: invalid time`);
    return null;
  }
  if (m.delivery !== 'Online' && m.delivery !== 'In-person') {
    errors.push(`${where}: invalid delivery`);
    return null;
  }
  return {
    day: m.day as Meeting['day'],
    start: m.start,
    end: m.end,
    delivery: m.delivery,
    location: typeof m.location === 'string' ? m.location : undefined,
  };
}

function validateSection(section: unknown, where: string, errors: string[]): Section | null {
  if (typeof section !== 'object' || section === null) {
    errors.push(`${where}: section is not an object`);
    return null;
  }
  const s = section as Record<string, unknown>;
  if (typeof s.id !== 'string' || !s.id) {
    errors.push(`${where}: section is missing an id`);
    return null;
  }
  if (!Array.isArray(s.meetings)) {
    errors.push(`${where}: section.meetings must be an array`);
    return null;
  }
  const meetings: Meeting[] = [];
  for (let i = 0; i < s.meetings.length; i++) {
    const meeting = validateMeeting(s.meetings[i], `${where} meeting ${i + 1}`, errors);
    if (meeting) meetings.push(meeting);
  }
  if (meetings.length !== s.meetings.length) return null;
  return {
    id: s.id,
    registrationCode: typeof s.registrationCode === 'string' ? s.registrationCode : undefined,
    label: typeof s.label === 'string' ? s.label : undefined,
    instructor: typeof s.instructor === 'string' ? s.instructor : undefined,
    meetings,
  };
}

export function importCoursesFromJson(text: string): JsonResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { courses: [], errors: ['File is not valid JSON'] };
  }

  const root = parsed as Record<string, unknown>;
  const rawCourses = Array.isArray(root?.courses)
    ? root.courses
    : Array.isArray(parsed)
      ? parsed
      : null;
  if (!rawCourses) {
    return { courses: [], errors: ['Expected a "courses" array'] };
  }

  const errors: string[] = [];
  const courses: Course[] = [];
  for (let i = 0; i < rawCourses.length; i++) {
    const raw = rawCourses[i] as Record<string, unknown>;
    const where = `Course ${i + 1}`;
    if (
      typeof raw?.id !== 'string' ||
      typeof raw?.code !== 'string' ||
      typeof raw?.name !== 'string'
    ) {
      errors.push(`${where}: missing id, code, or name`);
      continue;
    }
    if (!Array.isArray(raw.sections)) {
      errors.push(`${where}: sections must be an array`);
      continue;
    }
    const sections: Section[] = [];
    for (let j = 0; j < raw.sections.length; j++) {
      const section = validateSection(raw.sections[j], `${where} section ${j + 1}`, errors);
      if (section) sections.push(section);
    }
    if (sections.length !== raw.sections.length) continue;
    courses.push({
      id: raw.id,
      code: raw.code,
      name: raw.name,
      subject: typeof raw.subject === 'string' ? raw.subject : undefined,
      number: typeof raw.number === 'string' ? raw.number : undefined,
      credits: typeof raw.credits === 'number' ? raw.credits : undefined,
      term: typeof raw.term === 'string' ? raw.term : undefined,
      sections,
    });
  }

  if (errors.length > 0) {
    return { courses: [], errors };
  }
  return { courses, errors: [] };
}
