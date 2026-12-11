# Architecture

DemureCS is a client-only single-page app. There is no backend: course data is entered or
imported in the browser and kept in `localStorage`. This note covers how the code is laid
out, how the scheduling engine works and why, and where it falls short.

## Layers

```
views/, components/   React. Reads the store, renders, calls store actions.
        |
store/                One Zustand store. Holds the inputs, re-runs the engine when they change.
        |
scheduling/           The engine. Pure functions: courses + filters in, ranking out.
        |
domain/               The course model and pure helpers. No React, no store, no date library.
```

Each layer imports only from the ones below it. `domain/` and `scheduling/` have no React
in them, which is what lets the engine be tested against an oracle and benchmarked from a
plain Node script (`scripts/bench.ts`).

**Model.** A `Course` has `Section`s; a `Section` has zero or more weekly `Meeting`s (day,
start, end, delivery, room). The engine picks at most one section per course. Nothing in
the model is specific to one school; the SAIT CSV shape lives in one import adapter.

**State.** The store holds the dataset, the selected courses, the filters, the pinned
sections and the saved timetables, and persists those. The ranking is derived: every action
that changes an input re-runs the engine in the same update, so the UI can never show a
ranking that does not match the inputs. That is affordable because a search takes a few
milliseconds on a realistic term (see the benchmark in the README) and is capped by a node
budget on an unrealistic one.

**Routing.** Four views behind a small hash router (`app/router.ts`). Hash routes need no
server rewrites on GitHub Pages, and they let a share link carry its payload in the part of
the URL that is never sent to a server.

## The engine

The job: of every way to choose one section per course, find the choices with no time
conflict that respect the student's limits, and return the best 100 in order.

With `n` courses of `k` sections there are `k^n` choices. Enumerating them all and sorting
works for a small term and falls over quickly after that, so the engine does five things.

### 1. Limits before search

What the student asks for comes in two kinds. A **limit** must hold. A **preference** only
affects the order. Mixing them (an earlier version treated "mornings" as both) makes
results hard to explain.

Four limits can be judged one section at a time: earliest start, latest end, days kept
free, instructors to avoid. Those sections are dropped before the search starts, which
shrinks the tree at its root. A course left with no sections is not searched; it is
reported with a count of how many sections each limit removed, and that count is what the
UI turns into "all 3 of its sections end after 3:00 PM".

Two limits need more than one section. "At least N weekdays free" is checked during the
search as soon as too many weekdays are in use, because a day in use never becomes free
again. "Longest gap" has to wait for a complete timetable, because a later class can fill a
gap.

### 2. Most constrained course first

Courses are ordered by how many candidate sections they have left, fewest first. A course
with one possible section either fits or kills the branch immediately, which is cheaper to
find out at depth 1 than at depth 6.

### 3. Conflict checks by binary search

`domain/intervals.ts` keeps the booked meetings of the partial timetable in one array per
day, sorted by start time. Booked meetings never overlap each other, so a new meeting can
only collide with the neighbours of its insertion point. Finding that point is a binary
search. Meetings are converted to minutes once, before the search, so the inner loop does
no string parsing. The tests compare this index against a plain all-pairs check on random
input.

### 4. Top K in a heap, and a bound that prunes

Only the best `K = 100` timetables are kept, in a binary min-heap with the worst kept one
on top. Memory stays flat however many valid timetables exist.

Once the heap is full, most branches cannot produce anything that would make the cut. For
a partial timetable the engine computes an upper bound on the score of any completion:

- **Days.** The score falls as more days are used, and days in use only grow. The current
  count gives a valid bound.
- **Waiting time.** Idle time on a day is the span from first start to last end, minus time
  in class. A class added later can fill an existing gap minute for minute and no better.
  So the final idle time is at least the current idle time minus the most class minutes the
  remaining courses could add (a suffix sum computed once).
- **Time of day, delivery.** Each is a fraction of meetings that match. The bound gives the
  remaining courses their best-matching sections in the numerator and their shortest
  sections in the denominator.
- **Breaks preference.** Assumed perfect. There is no cheap bound, so this mode prunes less.

If the bound is strictly below the worst kept score, the branch is dropped. Strictly,
because ties are broken by section id and a branch that could tie must still be explored
for the ranking to be the same whatever order the tree is walked in.

The first version of this engine also said "branch and bound", but its bound assumed every
criterion was perfect, so it never pruned anything among complete timetables. The benchmark
in the README is there so that claim can be checked: it reports nodes visited with pruning
on and off. On small terms pruning does little, because conflict checks have already
removed most of the tree. On large ones it cuts the work about five times.

A test runs the search with and without pruning on seeded random terms under several filter
settings and requires identical output.

### 5. As many courses as will fit

Sometimes no timetable holds every course. The old engine skipped a course only when
nothing fit at that point in the walk, which is wrong: if A clashes with both B and C, and B
and C are compatible, a walk that places A first reports "A alone" and never finds "B and
C". That case is now a test.

The engine instead runs the search with zero courses left out; if that finds nothing, with
exactly one left out; then two. The first level that produces anything is by construction
the largest number of courses that fit. When this happens the result also lists pairs of
courses whose sections all overlap, since that is the usual cause.

### Scoring

Each timetable gets a score out of 100, a weighted mean of up to four criteria in `[0, 1]`:
days with classes (35), spacing (30), time of day (20), delivery (15). The last two are
left out of the mean until the student states a preference, so "no preference" does not
add free points and the breakdown the UI shows contains only what actually counted.

The weights are fixed. Letting the student tune them would be easy to build and hard to
use; limits cover the cases where something matters absolutely.

### Budget

The search stops after 400,000 nodes and sets `truncated`. The UI says so. On the laptop the
benchmark ran on that is under a second. A web worker would keep the page responsive during
longer searches; with the budget in place the search is short enough that I did not add
one.

## Share links

`share/codec.ts` packs a timetable into arrays (day as an index, times as minutes), turns
it into JSON, and base64url-encodes it into the hash: `#/t/1.<payload>`. The leading number
is a format version. A six-course timetable is roughly 1,200 characters. There is no
compression: the browser's `CompressionStream` would shorten it, at the cost of an async
decode and a harder-to-debug format.

The decoder treats the payload as hostile. It checks shapes, lengths, day indexes and time
ranges, and returns `null` for anything off, which the view turns into a plain "this link
does not hold a timetable". Decoded text is only ever rendered as text.

## UI notes

- The timetable is a CSS grid with absolutely positioned blocks, about 150 lines. A
  calendar library was the wrong tool: a timetable has weekdays, not dates.
- Online meetings are marked with a dashed edge and stripes as well as the word, so the
  distinction does not rest on color.
- On narrow screens the grid shrinks to show the shape of the week and a day-by-day agenda
  carries the details.
- Colors, type and spacing are CSS custom properties in `styles/tokens.css`, with a dark
  set keyed on the attribute Mantine sets. Fonts are self-hosted.

## What I would do next

- Model linked components (lecture + lab + tutorial) as one course with several choices.
- Move the search to a web worker and lift the node budget.
- A bound for the breaks preference.
- Import from a school's public timetable export where one exists.
