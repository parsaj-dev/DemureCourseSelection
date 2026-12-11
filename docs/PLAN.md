# Plan: DemureCS v2

Goal: a project that reads as a real, finished tool, with claims a reader can check in the
code or reproduce with one command. No invented users or numbers. Running cost stays at $0
(static site on GitHub Pages). All items below landed on 2026-12-11 in PR #1.

## What it is now (2026-12-11)

A client-only React app: load course sections (CSV, JSON, paste, by hand), pick courses,
press Generate, page through ranked conflict-free timetables. The layers are clean and the
logic has about 90 unit tests plus a Cypress smoke suite, and CI gates the deploy.

What holds it back:

- **The engine claims more than it does.** The branch-and-bound bound assumes every soft
  score is perfect, so it only ever prunes branches that drop a course. Hard limits are
  checked on complete schedules, not during the search. A course is skipped only when
  nothing fits at that point in the walk, so the search can miss a schedule that fits more
  courses (A clashes with B and with C: the walk keeps A and never tries B + C). There is no
  guard against a huge input freezing the tab.
- **Preferences are muddled.** "Morning" is both a hard majority filter and a soft score,
  behind a master "Enable filters" switch. Weekend classes count as free days, so a
  Saturday section ranks first on the sample.
- **The UI undersells it.** No landing or stated use case, default component styling, a
  date-based calendar widget showing this week's dates for a timetable that has none, and a
  phone layout where the calendar is unreadable. A ranked result gives one opaque "77%
  match" badge and no reason. "No schedules found" gives no reason either.

## What makes it stronger

1. **Engine, done properly**
   - [x] Limits (must hold) and preferences (ranked) are separate things. No master switch.
   - [x] Per-section limits (earliest start, latest end, free days, avoided instructors)
         filter candidates before the search; "at least N weekdays free" prunes during it.
   - [x] Complete coverage search: iterative deepening on dropped courses, so the result
         always fits the most courses possible. Checked against a brute-force oracle.
   - [x] A bound that actually prunes: days used only grow, and time-of-day and delivery
         fractions are bounded from per-course best cases. Soundness test: pruned run
         equals unpruned run.
   - [x] Most-constrained course first. A node budget with an honest "stopped early" flag.
   - [x] Search stats (nodes, pruned, kept, time) returned and shown.
   - [x] Every day of the week counts toward "days with classes".
   - [x] Diagnosis when courses do not fit: which limit removes which course, which pairs
         of courses always overlap.
2. **A UI worth the engine**
   - [x] Landing with the use case in one sentence and a one-click sample term.
   - [x] Results update as you change courses, limits and preferences. No Generate button.
   - [x] Own weekly timetable grid (no dates), and a day-by-day agenda on phones.
   - [x] "Why it ranks here": the score broken into its parts, in plain words.
   - [x] Section table with pin, registration codes and copy.
   - [x] Share a timetable as a link (encoded in the URL, no server).
   - [x] Saved timetables, export (.ics, .csv, image), a short How it works page.
   - [x] Own tokens and type, light and dark, 390px and laptop widths.
3. **Proof**
   - [x] Unit tests for the new engine behaviour, component tests, Cypress e2e on the main
         flows, format check in CI.
   - [x] `yarn bench`: a reproducible benchmark; the README quotes its output.
   - [x] README with new screenshots, an honest architecture note and a limits section.

## What gets cut

- `react-big-calendar` and `dayjs`: a timetable is not a calendar; the grid is ~150 lines.
- Tailwind: it was only used for three layout classes. CSS modules do the job.
- The "Enable filters" switch, the "hybrid" delivery preference and the opaque match badge.
- Toasts for routine actions. Status is shown where it happens.
- The Generate button and the numbered tabs.

## Not doing (and why)

- A backend or accounts: nothing here needs a server; share links carry their own data.
- Scraping a school's registration system: needs a login and breaks terms of use. Data
  comes in by CSV, JSON, paste or hand entry. The sample term is fictional and says so.
- Lecture + lab + tutorial bundles as one course: model them as separate courses for now.
- A web worker: the node budget keeps a search under a second; see the benchmark.
