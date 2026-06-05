import { GENERIC_CSV_HEADER, parseGenericCsv } from './genericCsv';
import type { Course } from '../types';

// A realistic dataset in the generic format, used by the "Load sample data" action so a
// first-time visitor can try the app without preparing a file. It models a full Term 3 load
// for a Software Development diploma: six courses, each with several competing sections
// (lecture/lab pairs, online vs in-person, mornings/afternoons/evenings, plus a couple of
// weekend options) so the ranking engine has real trade-offs to score. This is AI-generated
// demo data — instructors, rooms, and times are fictional. The same data ships as a
// downloadable file at samples/sait-software-development-term3.csv.
export const SAMPLE_CSV = `${GENERIC_CSV_HEADER}
"Object-Oriented Programming 2",CPRG 216,A01,Monday,08:00,09:30,In-person,Dr. Priya Raman,MC230
"Object-Oriented Programming 2",CPRG 216,A01,Wednesday,08:00,09:30,In-person,Dr. Priya Raman,MC230
"Object-Oriented Programming 2",CPRG 216,A01,Friday,08:00,09:30,In-person,Dr. Priya Raman,MC230
"Object-Oriented Programming 2",CPRG 216,B01,Tuesday,13:00,14:30,In-person,Dr. Priya Raman,MC318
"Object-Oriented Programming 2",CPRG 216,B01,Thursday,13:00,14:30,In-person,Dr. Priya Raman,MC318
"Object-Oriented Programming 2",CPRG 216,B01,Friday,13:00,14:30,Online,Dr. Priya Raman,
"Object-Oriented Programming 2",CPRG 216,C01,Monday,17:30,19:00,Online,Marcus Lindqvist,
"Object-Oriented Programming 2",CPRG 216,C01,Wednesday,17:30,19:00,Online,Marcus Lindqvist,
"Operating Systems and System Administration",CPSY 200,A01,Monday,10:00,11:30,In-person,Dr. Henry Okonkwo,NN305
"Operating Systems and System Administration",CPSY 200,A01,Thursday,10:00,11:30,In-person,Dr. Henry Okonkwo,NN305
"Operating Systems and System Administration",CPSY 200,A02,Monday,14:00,16:00,In-person,Dr. Henry Okonkwo,NN201
"Operating Systems and System Administration",CPSY 200,B01,Tuesday,09:00,10:30,Online,Sofia Marchetti,
"Operating Systems and System Administration",CPSY 200,B01,Thursday,09:00,10:30,Online,Sofia Marchetti,
"Operating Systems and System Administration",CPSY 200,B02,Friday,09:00,11:00,In-person,Sofia Marchetti,NN210
"Database Design and SQL",DATA 215,A01,Tuesday,11:00,12:30,In-person,Prof. Amelia Cho,AA112
"Database Design and SQL",DATA 215,A01,Thursday,11:00,12:30,In-person,Prof. Amelia Cho,AA112
"Database Design and SQL",DATA 215,A01,Wednesday,15:00,17:00,In-person,Prof. Amelia Cho,AA118
"Database Design and SQL",DATA 215,B01,Monday,13:00,14:30,Online,Prof. Amelia Cho,
"Database Design and SQL",DATA 215,B01,Wednesday,13:00,14:30,Online,Prof. Amelia Cho,
"Database Design and SQL",DATA 215,B01,Friday,10:00,12:00,In-person,Tomasz Nowak,AA118
"Database Design and SQL",DATA 215,W01,Saturday,09:00,12:00,In-person,Tomasz Nowak,AA112
"Full-Stack Web Development",WEBD 322,A01,Monday,11:30,13:00,In-person,Dr. Elena Vasquez,MB360
"Full-Stack Web Development",WEBD 322,A01,Wednesday,11:30,13:00,In-person,Dr. Elena Vasquez,MB360
"Full-Stack Web Development",WEBD 322,A01,Tuesday,15:30,17:00,Online,Dr. Elena Vasquez,
"Full-Stack Web Development",WEBD 322,B01,Tuesday,08:00,09:30,In-person,Raj Bhattacharya,MB344
"Full-Stack Web Development",WEBD 322,B01,Thursday,08:00,09:30,In-person,Raj Bhattacharya,MB344
"Full-Stack Web Development",WEBD 322,B01,Friday,14:00,15:30,In-person,Raj Bhattacharya,MB344
"Full-Stack Web Development",WEBD 322,C01,Thursday,18:00,21:00,Online,Raj Bhattacharya,
"Discrete Mathematics for Computing",MATH 238,A01,Monday,09:30,11:00,In-person,Dr. Wei Zhang,MC410
"Discrete Mathematics for Computing",MATH 238,A01,Wednesday,09:30,11:00,In-person,Dr. Wei Zhang,MC410
"Discrete Mathematics for Computing",MATH 238,B01,Tuesday,12:00,13:30,In-person,Dr. Wei Zhang,MC410
"Discrete Mathematics for Computing",MATH 238,B01,Thursday,12:00,13:30,In-person,Dr. Wei Zhang,MC410
"Discrete Mathematics for Computing",MATH 238,C01,Monday,16:00,17:30,Online,Dr. Fatima Al-Hassan,
"Discrete Mathematics for Computing",MATH 238,C01,Wednesday,16:00,17:30,Online,Dr. Fatima Al-Hassan,
"Technical Communication for Developers",COMM 238,A01,Friday,10:00,12:00,In-person,Prof. Daniel Whitfield,AA305
"Technical Communication for Developers",COMM 238,B01,Tuesday,16:00,18:00,Online,Prof. Daniel Whitfield,
"Technical Communication for Developers",COMM 238,C01,Thursday,14:00,16:00,In-person,Grace Adeyemi,AA309`;

// Downloadable starter file: the header plus two example rows the user can replace.
export const GENERIC_CSV_TEMPLATE = `${GENERIC_CSV_HEADER}
Intro to Programming,CS 101,A01,Monday,09:00,10:30,In-person,Dr. Smith,Room 200
Intro to Programming,CS 101,A01,Wednesday,09:00,10:30,Online,Dr. Smith,`;

export function loadSampleCourses(): Course[] {
  return parseGenericCsv(SAMPLE_CSV).courses;
}
