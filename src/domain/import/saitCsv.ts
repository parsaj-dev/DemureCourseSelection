// Import adapter for the SAIT course-export CSV. This is one preset among future formats:
// it owns the SAIT-specific rules (exactly two meetings per row, 5-digit CRN, 3-digit
// course number, Online/In-person delivery) and maps them onto the generic domain model.

import type { Course, DayOfWeek, MeetingDelivery, Section } from '../types';
import { DAYS_OF_WEEK } from '../types';
import { isValidTime, timeToMinutes } from '../time';

export interface SaitCsvResult {
  courses: Course[];
  errors: string[];
}

const EXPECTED_HEADER =
  'CourseName,Subject,CourseCode,FirstMeetingDay,FirstMeetingTime,FirstMeetingType,SecondMeetingDay,SecondMeetingTime,SecondMeetingType,CRN';

const DAY_SET = new Set<string>(DAYS_OF_WEEK);

function isDay(value: string): value is DayOfWeek {
  return DAY_SET.has(value);
}

function isDelivery(value: string): value is MeetingDelivery {
  return value === 'Online' || value === 'In-person';
}

// SAIT times arrive as "HH:MM-HH:MM"; split, validate, and ensure end follows start.
function parseTimeRange(range: string): { start: string; end: string } | null {
  const [start, end] = range.split('-');
  if (!start || !end || !isValidTime(start) || !isValidTime(end)) return null;
  if (timeToMinutes(end) <= timeToMinutes(start)) return null;
  return { start, end };
}

export function parseSaitCsv(csvContent: string): SaitCsvResult {
  const errors: string[] = [];

  const lines = csvContent
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0 || lines[0] !== EXPECTED_HEADER) {
    return { courses: [], errors: ['Invalid CSV header format'] };
  }

  const coursesById = new Map<string, Course>();
  const seenCrns = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const lineNumber = i + 1;
    const fields = lines[i].split(',');

    if (fields.length !== 10) {
      errors.push(`Line ${lineNumber}: expected 10 fields, got ${fields.length}`);
      continue;
    }

    const [
      courseName,
      subject,
      courseCode,
      firstDay,
      firstTime,
      firstType,
      secondDay,
      secondTime,
      secondType,
      crn,
    ] = fields;

    if (!courseName || !subject || !courseCode || !crn) {
      errors.push(`Line ${lineNumber}: missing required fields`);
      continue;
    }
    if (!/^\d{5}$/.test(crn)) {
      errors.push(`Line ${lineNumber}: invalid CRN ${crn}`);
      continue;
    }
    if (seenCrns.has(crn)) {
      errors.push(`Line ${lineNumber}: duplicate CRN ${crn}`);
      continue;
    }
    if (!/^\d{3}$/.test(courseCode)) {
      errors.push(`Line ${lineNumber}: invalid course code ${courseCode}`);
      continue;
    }
    if (!isDay(firstDay) || !isDay(secondDay)) {
      errors.push(`Line ${lineNumber}: invalid meeting day`);
      continue;
    }
    if (!isDelivery(firstType) || !isDelivery(secondType)) {
      errors.push(`Line ${lineNumber}: invalid meeting type`);
      continue;
    }

    const firstRange = parseTimeRange(firstTime);
    const secondRange = parseTimeRange(secondTime);
    if (!firstRange || !secondRange) {
      errors.push(`Line ${lineNumber}: invalid meeting time`);
      continue;
    }

    seenCrns.add(crn);

    const section: Section = {
      id: crn,
      registrationCode: crn,
      meetings: [
        { day: firstDay, start: firstRange.start, end: firstRange.end, delivery: firstType },
        { day: secondDay, start: secondRange.start, end: secondRange.end, delivery: secondType },
      ],
    };

    const courseId = `${subject}${courseCode}`;
    let course = coursesById.get(courseId);
    if (!course) {
      course = {
        id: courseId,
        code: `${subject} ${courseCode}`,
        subject,
        number: courseCode,
        name: courseName,
        sections: [],
      };
      coursesById.set(courseId, course);
    }
    course.sections.push(section);
  }

  // Any malformed row invalidates the import so the user fixes their data, matching the
  // previous all-or-nothing behavior.
  if (errors.length > 0) {
    return { courses: [], errors };
  }

  return { courses: [...coursesById.values()], errors: [] };
}
