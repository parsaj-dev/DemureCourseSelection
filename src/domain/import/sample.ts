import { GENERIC_CSV_HEADER, parseGenericCsv } from './genericCsv';
import type { Course } from '../types';

// A small but realistic dataset in the generic format, used by the "Load sample data" action
// so a first-time visitor can try the app without preparing a file. Each course has a couple
// of sections at different times so the engine has real choices to rank.
export const SAMPLE_CSV = `${GENERIC_CSV_HEADER}
Intro to Programming,CS 101,A01,Monday,09:00,10:30,In-person,Dr. Ada Lovelace,Tech 200
Intro to Programming,CS 101,A01,Wednesday,09:00,10:30,In-person,Dr. Ada Lovelace,Tech 200
Intro to Programming,CS 101,B01,Tuesday,13:00,14:30,In-person,Dr. Ada Lovelace,Tech 200
Intro to Programming,CS 101,B01,Thursday,13:00,14:30,Online,Dr. Ada Lovelace,
Calculus I,MATH 110,A,Monday,11:00,12:00,In-person,Dr. Carl Gauss,Sci 110
Calculus I,MATH 110,A,Wednesday,11:00,12:00,In-person,Dr. Carl Gauss,Sci 110
Calculus I,MATH 110,A,Friday,11:00,12:00,In-person,Dr. Carl Gauss,Sci 110
Calculus I,MATH 110,B,Tuesday,09:00,10:30,In-person,Dr. Carl Gauss,Sci 110
Calculus I,MATH 110,B,Thursday,09:00,10:30,In-person,Dr. Carl Gauss,Sci 110
Technical Writing,ENGL 205,A,Monday,14:00,15:30,Online,Prof. Jane Austen,
Technical Writing,ENGL 205,A,Wednesday,14:00,15:30,Online,Prof. Jane Austen,
Technical Writing,ENGL 205,B,Tuesday,11:00,12:30,In-person,Prof. Jane Austen,Arts 12
Technical Writing,ENGL 205,B,Thursday,11:00,12:30,In-person,Prof. Jane Austen,Arts 12
Physics I,PHYS 130,A,Monday,13:00,14:30,In-person,Dr. Isaac Newton,Sci 5
Physics I,PHYS 130,A,Thursday,15:00,16:30,In-person,Dr. Isaac Newton,Lab 2
Physics I,PHYS 130,B,Tuesday,15:00,16:30,In-person,Dr. Isaac Newton,Sci 5
Physics I,PHYS 130,B,Friday,13:00,14:30,In-person,Dr. Isaac Newton,Lab 2`;

// Downloadable starter file: the header plus two example rows the user can replace.
export const GENERIC_CSV_TEMPLATE = `${GENERIC_CSV_HEADER}
Intro to Programming,CS 101,A01,Monday,09:00,10:30,In-person,Dr. Smith,Room 200
Intro to Programming,CS 101,A01,Wednesday,09:00,10:30,Online,Dr. Smith,`;

export function loadSampleCourses(): Course[] {
  return parseGenericCsv(SAMPLE_CSV).courses;
}
