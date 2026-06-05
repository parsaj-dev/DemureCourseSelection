import { GENERIC_CSV_HEADER, parseGenericCsv } from './genericCsv';
import type { Course } from '../types';
// Single source of truth for the sample dataset: the same file users can download from
// samples/. Imported raw so the inline copy can't drift out of sync. The parser ignores the
// file's '#' comment lines, so its header banner comes along harmlessly.
import sampleCsv from '../../../samples/sait-software-development-term3.csv?raw';

// The realistic dataset behind the "Load sample data" action, so a first-time visitor can try
// the app without preparing a file. It models a full Term 3 load for a Software Development
// diploma with several competing sections per course (lecture/lab pairs, online vs in-person,
// mornings/afternoons/evenings, plus weekend options) so the ranking engine has real
// trade-offs to score. AI-generated demo data - instructors, rooms, and times are fictional.
export const SAMPLE_CSV = sampleCsv;

// Downloadable starter file: the header plus two example rows the user can replace.
export const GENERIC_CSV_TEMPLATE = `${GENERIC_CSV_HEADER}
Intro to Programming,CS 101,A01,Monday,09:00,10:30,In-person,Dr. Smith,Room 200
Intro to Programming,CS 101,A01,Wednesday,09:00,10:30,Online,Dr. Smith,`;

export function loadSampleCourses(): Course[] {
  return parseGenericCsv(SAMPLE_CSV).courses;
}
