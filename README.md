# DemureCourseSelection

A course schedule builder for students. Feed it the section offerings for the courses you
need, set your preferences, and it generates conflict-free weekly timetables and ranks them
so the best fit shows up first. It started as a quick tool for picking SAIT classes and is
being reworked into a general, school-agnostic scheduler.

> Status: actively being rebuilt. The core upload/generate/preview flow works today; the
> generalized data model, the new ranking engine, and richer data-entry modes are landing
> incrementally.

## Features

- Upload course section data and pick which courses you want.
- Generate every conflict-free combination of sections.
- Browse results in a weekly calendar with light/dark themes.
- Filter by delivery mode, time of day, compactness, and days off.
- Click a class to copy its registration number (CRN).

Planned (see roadmap): manual and paste-based data entry, a weighted ranking engine,
exportable schedules (ICS/PNG/CSV), saved favorites, and school presets.

## Tech stack

- React 18 + TypeScript + Vite
- Mantine 7 for components, TailwindCSS for layout utilities
- Zustand for state (planned), dayjs for dates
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

## Course data format

Until the flexible importer lands, the app accepts a CSV with this exact header:

```
CourseName,Subject,CourseCode,FirstMeetingDay,FirstMeetingTime,FirstMeetingType,SecondMeetingDay,SecondMeetingTime,SecondMeetingType,CRN
```

Each row is one section with two weekly meetings. Times use 24-hour `HH:MM-HH:MM` ranges,
days are full names (`Monday`), and meeting type is `Online` or `In-person`. Example:

```
Software Testing and Deployment,CPRG,305,Monday,13:00-14:50,Online,Thursday,13:00-14:50,In-person,30922
```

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
