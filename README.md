# DemureCS

A course timetable planner. Give it the sections your school offers, tick the courses you
need, and it finds every combination with no time conflict and ranks them best first, with
the reason each one ranks where it does.

Live at **[demurecs.parsaj.dev](https://demurecs.parsaj.dev)**. It is a static site: the
search runs in your browser and your course data never leaves it.

![The planner: courses and limits on the left, the top-ranked timetable on the right](docs/images/planner-light.png)

<p align="center">
  <img src="docs/images/diagnosis-dark.png" alt="Dark theme, with the explanation shown when a limit rules a course out" width="74%" />
  <img src="docs/images/phone-planner.png" alt="The same ranking on a phone: a small grid and a day-by-day agenda" width="21.5%" />
</p>

## Why it exists

At registration time each course has several sections and many of them overlap. Working out
by hand which combinations fit, and which of those gives you Fridays off or no 8 a.m.
starts, is slow and error-prone. This started as a quick tool for picking classes at SAIT;
this version works with any school's sections.

## What it does

- **Ranks every timetable that fits.** Results update as you tick courses or change a
  setting; there is no Generate button.
- **Limits and preferences are different things.** A limit (no class before 10, Fridays
  free, an instructor to avoid, a longest gap) is never broken. A preference (mornings,
  online, breaks between classes) only changes the order.
- **Explains itself.** Each timetable shows its score out of 100 broken into its parts in
  plain words. When a course cannot fit, it says which limit removed it or which two
  courses always overlap.
- **Fits as many courses as possible.** If no timetable holds every course, it shows the
  ones that hold the most and names the course each leaves out.
- **Pin a section** to keep it in every timetable, then compare what is left.
- **Share a timetable as a link.** The timetable is packed into the URL itself, so the link
  opens anywhere with no account and no server.
- **Save and export.** Keep a shortlist, export to a calendar file (.ics), a spreadsheet
  (.csv) or a picture, copy the registration codes.
- **Bring data four ways:** upload a CSV or JSON file, paste rows, type sections in, or load
  the sample term.
- Light and dark themes, usable on a phone (a small grid plus a day-by-day agenda).

## How the search works

Short version; [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the reasoning and the
trade-offs.

1. Limits that can be judged one section at a time are applied first, shrinking each
   course's list of candidate sections.
2. Courses are placed most-constrained first.
3. A depth-first search books one section per course. Booked meetings are kept sorted per
   day, so a conflict check is a binary search.
4. Only the best 100 are kept, in a bounded min-heap. For each partial timetable the engine
   computes the best score it could still reach, and abandons the branch if that cannot
   beat the worst one kept (branch and bound).
5. If nothing fits every course, the search repeats allowing one course to be left out,
   then two, so the result always fits the most courses possible.

### Measured

`yarn bench` prints this table. These numbers are from one run on a laptop (Ryzen 5 7640U,
Node 24), median of 5. The sample term is the bundled one; the others are seeded random
terms of _courses x sections_, two meetings per section.

| Term        | Combinations   | Pruning | Nodes visited | Timetables scored | Median ms |
| ----------- | -------------- | ------- | ------------: | ----------------: | --------: |
| Sample term | 972            | on      |           378 |               189 |       2.9 |
|             |                | off     |           415 |               221 |       3.0 |
| 6 x 5       | 15,625         | on      |         1,421 |               651 |       9.5 |
|             |                | off     |         1,421 |               651 |       8.6 |
| 8 x 8       | 16,777,216     | on      |        19,912 |             5,440 |        92 |
|             |                | off     |        64,049 |            30,309 |       462 |
| 10 x 10     | 10,000,000,000 | on      |       268,423 |            30,814 |       790 |
|             |                | off     | 400,001 (cap) |           104,604 |     1,949 |

What this shows, and what it does not: conflict checks alone remove most of the search
space; branch and bound adds little on small terms and roughly a 5x cut on large ones. On
the 10 x 10 term the unpruned run hits the node budget and stops early, the pruned run
finishes. These are synthetic terms, not measurements from real users. The How it works
page in the app runs the sample-term comparison on your own device.

## Limits

- It does not fetch course offerings from any school; that needs a login and is usually
  against a registration system's terms. You bring the data. The sample term is fictional
  (plausible course names, invented instructors, rooms and times).
- It knows nothing about seats, waitlists, prerequisites or travel time between buildings.
- A course is one choice of section. A lecture with a separate lab is entered as two
  courses.
- The search stops after 400,000 nodes and says so. Past that the ranking is the best
  found, not a proven best.
- Data lives in the browser's local storage. No accounts, no sync between devices.

## Stack

React 18, TypeScript, Vite. Mantine 7 for form controls, menus and dialogs, styled with CSS
modules and custom properties. Zustand for state with local-storage persistence. Vitest and
React Testing Library for unit and component tests, Cypress for end-to-end. GitHub Actions
for CI and for the deploy to GitHub Pages.

The timetable grid, the scheduling engine, the heap, the CSV parser, the iCalendar export
and the share-link format are written for this project and have no library behind them.

## Run it

Node 24 and Yarn 4 (via Corepack).

```bash
corepack enable
yarn install
yarn dev        # http://localhost:5173
```

| Script              | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `yarn dev`          | Vite dev server                                |
| `yarn build`        | Typecheck and production build                 |
| `yarn test`         | Unit and component tests (Vitest)              |
| `yarn e2e`          | Build, serve, and run the Cypress suite        |
| `yarn bench`        | Benchmark the engine and print the table above |
| `yarn lint`         | ESLint, warnings fail                          |
| `yarn format:check` | Prettier check                                 |

## Tests

128 unit and component tests and 9 end-to-end specs. The ones worth reading:

- `src/scheduling/engine.test.ts` checks the engine against a brute-force oracle on seeded
  random terms, checks that the pruned search returns exactly what the unpruned one does,
  and holds a counter-example for the coverage bug the old engine had.
- `src/domain/intervals.test.ts` checks the sorted interval index against a pairwise scan.
- `src/share/codec.test.ts` round-trips share links and rejects malformed ones.
- `cypress/e2e/smoke.cy.ts` drives the built app: sample term, limits, pins, saving,
  opening a share link cold, pasted CSV, and the phone layout.

CI runs format, lint, typecheck, unit tests, build and Cypress on every pull request. The
deploy to GitHub Pages only runs after the same checks pass on `main`.

## Course data formats

**Generic CSV** (recommended): one row per weekly meeting, columns matched by header name.
Rows that share a code and section are grouped. Lines starting with `#` are ignored.

```
Course,Code,Section,Day,Start,End,Delivery,Instructor,Location
Intro to Programming,CS 101,A01,Monday,09:00,10:30,In-person,Dr. Smith,Room 200
Intro to Programming,CS 101,A01,Wednesday,09:00,10:30,Online,Dr. Smith,
```

Times are 24-hour `HH:MM`, days are full names, delivery is `In-person` or `Online`.
`Instructor` and `Location` are optional.

**SAIT export**: the two-meetings-per-row shape the first version read.

```
CourseName,Subject,CourseCode,FirstMeetingDay,FirstMeetingTime,FirstMeetingType,SecondMeetingDay,SecondMeetingTime,SecondMeetingType,CRN
Software Testing and Deployment,CPRG,305,Monday,13:00-14:50,Online,Thursday,13:00-14:50,In-person,30922
```

**JSON**: what "Export as JSON" in the app writes; it can be loaded back.

## Layout

```
src/
  domain/       Course model, time and interval helpers, CSV and JSON importers
  scheduling/   The engine: search, scoring, limits, heap, diagnosis, explanations
  store/        Zustand store; re-ranks whenever an input changes
  share/        Share-link encoding
  export/       .ics and .csv export
  components/   Timetable grid, agenda, data dialog, shared pieces
  views/        Landing, Planner, Saved, Shared, About
  app/          Shell, header, hash router
scripts/        bench.ts
cypress/e2e/    End-to-end specs
docs/           Architecture note, plan, screenshots
```

## License

GPL-3.0. See [LICENSE](LICENSE).
