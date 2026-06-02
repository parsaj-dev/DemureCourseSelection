# DemureCourseSelection

A course schedule builder for students. Feed it the section offerings for the courses you
need, set your preferences, and it generates conflict-free weekly timetables and ranks them
so the best fit shows up first. It started as a quick tool for picking SAIT classes and is
being reworked into a general, school-agnostic scheduler.

> Status: actively being rebuilt. The core upload/generate/preview flow works today; the
> generalized data model, the new ranking engine, and richer data-entry modes are landing
> incrementally.

## Features

- Get course data in several ways: upload a CSV or JSON file, paste CSV, enter courses by
  hand, or load bundled sample data to try it instantly.
- Two CSV formats: a flexible generic format (any school, variable meetings) and a SAIT
  course-export preset.
- Conflict-free schedules ranked best-first by a weighted score (course coverage, gaps,
  days off, time-of-day fit, delivery fit).
- Browse results in a weekly calendar or a best-first list; a match-quality badge shows how
  good each schedule is.
- Filter by delivery mode, time of day, compactness, and days off, plus hard limits:
  earliest start, latest end, max gap, specific free days, and instructors to avoid.
- Pin (lock) a section so every ranked schedule keeps it.
- Save schedules you like and revisit them under the Saved tab.
- Export a schedule to a calendar file (.ics), a spreadsheet (.csv), or copy all CRNs.
- Your entered data, selection, preferences, pins, and saved schedules persist across
  refreshes. Export your whole dataset to JSON or download a CSV template.
- Export the calendar itself as a PNG image. Responsive layout with light and dark themes.

## Tech stack

- React 18 + TypeScript + Vite
- Mantine 7 for components, TailwindCSS (v4, utilities only) for layout
- Zustand for state (with localStorage persistence), dayjs for dates
- Vitest + React Testing Library for unit/component tests, Cypress for e2e

## Getting started

This repo uses Node 24 and Yarn (Berry). Do not use npm.

```bash
nvm use 24
yarn install
yarn dev
```

The dev server runs at http://localhost:5173/SaitDemureSelection/.

## Scripts

| Script               | What it does                                  |
| -------------------- | --------------------------------------------- |
| `yarn dev`           | Start the Vite dev server                     |
| `yarn build`         | Typecheck and build for production            |
| `yarn preview`       | Preview the production build locally          |
| `yarn typecheck`     | Run the TypeScript compiler with no emit      |
| `yarn lint`          | Lint the `src` tree (warnings fail)           |
| `yarn format`        | Format with Prettier                          |
| `yarn test`          | Run unit/component tests once                 |
| `yarn test:watch`    | Run tests in watch mode                       |
| `yarn test:coverage` | Run tests with a coverage report              |
| `yarn e2e`           | Start the dev server and run Cypress headless |
| `yarn e2e:open`      | Start the dev server and open Cypress         |

## Course data formats

### Generic CSV (recommended)

One row per meeting, columns matched by header name (order is flexible, extra columns are
ignored). A section can have any number of meetings; rows sharing a code and section are
grouped together. Download a starter file from the app with the "CSV template" button.

```
Course,Code,Section,Day,Start,End,Delivery,Instructor,Location
Intro to Programming,CS 101,A01,Monday,09:00,10:00,In-person,Dr. Smith,Room 200
Intro to Programming,CS 101,A01,Wednesday,09:00,10:00,Online,Dr. Smith,
```

Times are 24-hour `HH:MM`, days are full names (`Monday`), and delivery is `In-person` or
`Online` (a few synonyms like `in person` and `f2f` are accepted).

### SAIT course export (preset)

The app also reads the SAIT export format, which packs two meetings per row:

```
CourseName,Subject,CourseCode,FirstMeetingDay,FirstMeetingTime,FirstMeetingType,SecondMeetingDay,SecondMeetingTime,SecondMeetingType,CRN
Software Testing and Deployment,CPRG,305,Monday,13:00-14:50,Online,Thursday,13:00-14:50,In-person,30922
```

### JSON

Export the current dataset to JSON from the app and re-import it later. The shape mirrors
the in-memory model (`{ "courses": [ { "id", "code", "name", "sections": [...] } ] }`).

## Testing

Unit and component tests live next to the code they cover (`*.test.ts(x)`) and run on
jsdom. End-to-end specs live in `cypress/e2e`. Run `yarn test` for the unit suite and
`yarn e2e` for the browser suite.

## Deployment

Pushes to `main` build and publish to GitHub Pages via the workflow in
`.github/workflows/deploy.yml`. The Vite `base` path must match the repository name.

## Roadmap

The full plan is tracked in `.devplan.md` (local, not committed). High level:

1. Project hygiene and tooling (done)
2. Generalized, school-agnostic domain model
3. Weighted ranking engine (sweep-line conflicts, backtracking with pruning, top-K heap)
4. Flexible data entry and import
5. Richer filters, export, and saved schedules
6. Visual polish and accessibility
7. Documentation and release
