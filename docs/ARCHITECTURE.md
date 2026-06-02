# Architecture

DemureCourseSelection is a client-only single-page app. There is no backend: course data
lives in the browser (entered or imported by the user) and is persisted to `localStorage`.
The code is organized in layers, from framework-free logic at the bottom to React components
at the top. Each layer only depends on the ones below it, which keeps the interesting parts
(the model and the scheduling engine) testable in isolation.

```
components/   React + Mantine views (Config, Calendar, Saved, DataSource, Schedule, Filters)
   |
store/        Zustand store: app state, actions, localStorage persistence
   |
scheduling/   Ranking engine: generator, scoring, filters, heap, result types
   |
domain/       Framework-free model + pure helpers (time, conflicts, intervals, import)
```

## Layers

### `domain/`

The vocabulary of the app and the pure functions over it. Nothing here imports React, the
store, or a date library.

- `types.ts` defines the model: a `Course` has `Section`s, a `Section` has zero or more
  weekly `Meeting`s. The model is deliberately school-agnostic. SAIT-specific assumptions
  (exactly two meetings, a 5-digit CRN, a 3-digit code) live only in the import adapter, not
  in the model.
- `time.ts`, `conflicts.ts`, `section.ts` are small, exhaustively tested helpers.
- `intervals.ts` holds the conflict-detection data structures (see the algorithm notes).
- `import/` turns external formats into the model: a CSV tokenizer, a generic long-format
  CSV importer, the SAIT preset, JSON import/export, and a bundled sample dataset.

### `scheduling/`

Given a set of courses and the user's preferences, produce ranked schedules.

- `engine.ts` is the search.
- `scoring.ts` grades a schedule.
- `filters.ts` defines the preference model and the hard constraints.
- `heap.ts` is a generic binary min-heap used as a bounded priority queue.
- `types.ts` defines `Schedule` / `ScoredSchedule` and the schedule signature.

### `store/`

A single Zustand store holds the dataset, selection, preferences, pins (locks), favorites,
and the current result. The `persist` middleware mirrors the durable parts to `localStorage`
(the generated result is derived and recomputed rather than stored). Sets are serialized as
arrays, and a `merge` step backfills fields added in later versions so old saved data keeps
working.

### `components/`

Mantine components, themed with the Nord palette (`theme/nord.ts`). The calendar uses
`react-big-calendar` with a dayjs localizer. Tailwind (utilities only, no preflight) handles
a little responsive layout on top of Mantine.

## The scheduling engine

This is the heart of the app. The job: out of every way to pick one section per requested
course, find the conflict-free combinations and surface the best ones first.

A naive approach (enumerate every combination, filter, sort) is simple but blows up: with
`n` courses and `k` sections each there are `k^n` combinations, and most are conflicting or
mediocre. The engine instead combines four ideas.

### 1. Sweep-line / interval conflict detection

Two sections conflict if any of their meetings overlap on the same day. Checking that pairwise
across a whole schedule is `O(m^2)` in the number of meetings. Instead, `domain/intervals.ts`
keeps booked meetings in a per-day structure sorted by start time. Because the booked
intervals never overlap each other, testing a new meeting only requires looking at the two
neighbors around its insertion point, found with a binary search: `O(log m)` per check. The
standalone `hasOverlap` function uses the same sweep-line idea to validate a whole schedule
in one `O(m log m)` pass. The incremental `DayIntervalSet` is verified against a brute-force
oracle in the tests.

### 2. Backtracking search with constraint pruning

The engine walks the courses in order, and for each one tries every section that does not
clash with the sections already chosen, recursing. A section that conflicts is skipped before
recursing, so whole subtrees of doomed combinations are never explored. A course with no
fitting section is skipped entirely, so a single hard-to-place course does not wipe out the
schedule.

### 3. Weighted scoring

A complete schedule is graded in `scoring.ts` on a handful of normalized criteria: course
coverage, idle gaps between classes, free weekdays, time-of-day fit, and delivery fit. These
are combined into one weighted score. Coverage is weighted high enough to dominate, so a
schedule that fits more courses always ranks above one that fits fewer; the softer criteria
only break ties. This is what makes results come out best-first instead of in an arbitrary
order.

### 4. Bounded top-K heap + branch and bound

We rarely want thousands of schedules, just the best handful. The engine keeps only the top
`K` (default 200) in a min-heap ordered by score, so the worst kept schedule is always on top
and cheap to evict in `O(log K)`. Memory stays bounded no matter how large the search space.

Once that heap is full, the search prunes: at each node it computes an optimistic upper bound
on any schedule reachable from here (assume every remaining course is placed and every soft
criterion is perfect). If that bound cannot beat the worst schedule currently kept, the entire
branch is abandoned. This is classic branch and bound, and the tests prove it is sound: the
bounded run returns exactly the same top-K as an unbounded run.

### Determinism

Ties are broken by a stable schedule signature (the sorted section ids), so the same input
always produces the same ordering. There is no randomness anywhere in the result.

## Testing

- Unit and component tests live next to the code (`*.test.ts(x)`), run on jsdom with Vitest.
  The domain and scheduling layers are covered thoroughly, including oracle/property tests for
  the interval index, the heap, and the engine, plus a performance guard.
- End-to-end tests (`cypress/e2e`) drive the real app through the core flows against a
  production preview build.
