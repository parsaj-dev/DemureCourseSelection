import { describe, it, expect, beforeEach } from 'vitest';
import { useScheduleStore } from './scheduleStore';
import type { Course } from '../domain/types';

const courses: Course[] = [
  {
    id: 'A',
    code: 'A 100',
    name: 'Alpha',
    sections: [
      {
        id: 'A1',
        meetings: [{ day: 'Monday', start: '09:00', end: '10:00', delivery: 'In-person' }],
      },
      {
        id: 'A2',
        meetings: [{ day: 'Tuesday', start: '09:00', end: '10:00', delivery: 'Online' }],
      },
    ],
  },
  {
    id: 'B',
    code: 'B 100',
    name: 'Beta',
    sections: [
      {
        id: 'B1',
        meetings: [{ day: 'Wednesday', start: '09:00', end: '10:00', delivery: 'In-person' }],
      },
    ],
  },
];

const reset = () => {
  localStorage.clear();
  useScheduleStore.setState({
    courses: [],
    selectedCourseIds: new Set(),
    locks: {},
    favorites: [],
    result: null,
    currentIndex: 0,
  });
};

describe('scheduleStore', () => {
  beforeEach(reset);

  it('selects every course when a dataset loads', () => {
    useScheduleStore.getState().loadCourses(courses);
    expect([...useScheduleStore.getState().selectedCourseIds].sort()).toEqual(['A', 'B']);
  });

  it('toggling a course clears the current result', () => {
    const store = useScheduleStore.getState();
    store.loadCourses(courses);
    store.generate();
    expect(useScheduleStore.getState().result).not.toBeNull();

    useScheduleStore.getState().toggleCourse('B');
    expect(useScheduleStore.getState().result).toBeNull();
    expect(useScheduleStore.getState().selectedCourseIds.has('B')).toBe(false);
  });

  it('generates schedules and clamps navigation to the available range', () => {
    const store = useScheduleStore.getState();
    store.loadCourses(courses);
    const result = store.generate();
    expect(result.schedules.length).toBe(2);

    useScheduleStore.getState().goPrev();
    expect(useScheduleStore.getState().currentIndex).toBe(0);

    useScheduleStore.getState().goNext();
    expect(useScheduleStore.getState().currentIndex).toBe(1);
    useScheduleStore.getState().goNext();
    expect(useScheduleStore.getState().currentIndex).toBe(1);
  });

  it('persists the dataset and selection to localStorage but not the result', () => {
    const store = useScheduleStore.getState();
    store.loadCourses(courses);
    store.generate();

    const raw = localStorage.getItem('demure-course-selection');
    expect(raw).not.toBeNull();
    const persisted = JSON.parse(raw!).state;
    expect(persisted.courses).toHaveLength(2);
    expect(persisted.selectedCourseIds.sort()).toEqual(['A', 'B']);
    expect(persisted.result).toBeUndefined();
  });

  it('toggling a lock pins a section and re-ranks the result', () => {
    const store = useScheduleStore.getState();
    store.loadCourses(courses);
    store.generate();

    useScheduleStore.getState().toggleLock('A', 'A2');
    expect(useScheduleStore.getState().locks).toEqual({ A: 'A2' });
    const result = useScheduleStore.getState().result!;
    for (const schedule of result.schedules) {
      const a = schedule.entries.find((e) => e.course.id === 'A');
      if (a) expect(a.section.id).toBe('A2');
    }

    // Toggling the same lock again clears it.
    useScheduleStore.getState().toggleLock('A', 'A2');
    expect(useScheduleStore.getState().locks).toEqual({});
  });

  it('toggles favorites and dedupes by signature', () => {
    const store = useScheduleStore.getState();
    store.loadCourses(courses);
    const result = store.generate();
    const best = result.schedules[0];

    useScheduleStore.getState().toggleFavorite(best);
    expect(useScheduleStore.getState().favorites).toHaveLength(1);

    // Saving the same schedule again removes it.
    useScheduleStore.getState().toggleFavorite(best);
    expect(useScheduleStore.getState().favorites).toHaveLength(0);
  });

  it('merges a manually added section into a new or existing course', () => {
    const make = (id: string) => ({
      id,
      meetings: [
        { day: 'Monday' as const, start: '09:00', end: '10:00', delivery: 'Online' as const },
      ],
    });

    const store = useScheduleStore.getState();
    store.addSection({ code: 'CS 101', name: 'Intro' }, make('s1'));
    let state = useScheduleStore.getState();
    expect(state.courses).toHaveLength(1);
    expect(state.courses[0].id).toBe('CS101');
    expect(state.selectedCourseIds.has('CS101')).toBe(true);

    // Same code (whitespace and case insensitive) appends rather than duplicating.
    useScheduleStore.getState().addSection({ code: 'cs101', name: 'Intro' }, make('s2'));
    state = useScheduleStore.getState();
    expect(state.courses).toHaveLength(1);
    expect(state.courses[0].sections).toHaveLength(2);
  });
});
