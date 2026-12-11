import { describe, it, expect, beforeEach } from 'vitest';
import type { Course, Meeting, Section } from '../domain/types';
import { defaultFilters } from '../scheduling/filters';
import { scheduleSignature } from '../scheduling/types';
import { useScheduleStore } from './scheduleStore';

const section = (id: string, day: Meeting['day'], delivery: Meeting['delivery']): Section => ({
  id,
  meetings: [{ day, start: '09:00', end: '10:00', delivery }],
});

const course = (id: string, name: string, sections: Section[]): Course => ({
  id,
  code: `${id} 100`,
  name,
  sections,
});

const courses = [
  course('A', 'Alpha', [section('A1', 'Monday', 'In-person'), section('A2', 'Tuesday', 'Online')]),
  course('B', 'Beta', [section('B1', 'Wednesday', 'In-person')]),
];

const getState = useScheduleStore.getState;
const signatures = () => getState().result?.schedules.map(scheduleSignature);
const currentSignature = () => {
  const { currentIndex, result } = getState();
  return scheduleSignature(result!.schedules[currentIndex]);
};

describe('scheduleStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useScheduleStore.setState({
      courses: [],
      selectedCourseIds: new Set(),
      filters: defaultFilters,
      locks: {},
      favorites: [],
      result: null,
      searchMs: 0,
      currentIndex: 0,
    });
  });

  it('selects every course and ranks schedules immediately when a dataset loads', () => {
    getState().loadCourses(courses);

    expect(getState().selectedCourseIds).toEqual(new Set(['A', 'B']));
    expect(signatures()).toEqual(['A1-B1', 'A2-B1']);
  });

  it('re-ranks when a course is deselected or reselected', () => {
    const store = getState();
    store.loadCourses(courses);

    store.toggleCourse('B');
    expect(getState().selectedCourseIds).toEqual(new Set(['A']));
    expect(signatures()).toEqual(['A1', 'A2']);

    store.toggleCourse('B');
    expect(signatures()).toEqual(['A1-B1', 'A2-B1']);
  });

  it('clears the result and search state when the last course is deselected', () => {
    const store = getState();
    store.loadCourses([courses[0]]);
    store.setIndex(1);
    store.toggleCourse('A');

    expect(getState()).toMatchObject({
      selectedCourseIds: new Set(),
      result: null,
      searchMs: 0,
      currentIndex: 0,
    });
  });

  it('goes back to the new best schedule after a preference changes', () => {
    const store = getState();
    store.loadCourses(courses);
    store.setIndex(1);

    store.setFilters({ ...defaultFilters, delivery: 'online' });

    expect(signatures()).toEqual(['A2-B1', 'A1-B1']);
    expect(getState().currentIndex).toBe(0);
  });

  it('keeps viewing the same schedule when one of its sections is pinned', () => {
    const store = getState();
    store.loadCourses(courses);
    store.setIndex(1);
    const viewing = currentSignature();
    const pinned = getState().result!.schedules[1].entries.find((e) => e.course.id === 'A')!;

    store.toggleLock('A', pinned.section.id);

    expect(currentSignature()).toBe(viewing);
  });

  it('resets to index zero when the viewed schedule disappears', () => {
    const store = getState();
    store.loadCourses(courses);
    store.setIndex(1);
    const viewing = currentSignature();

    store.setFilters({ ...defaultFilters, requiredFreeDays: ['Tuesday'] });

    expect(signatures()).toEqual(['A1-B1']);
    expect(signatures()).not.toContain(viewing);
    expect(getState().currentIndex).toBe(0);
  });

  it('re-ranks when a section is pinned and when it is unpinned', () => {
    const store = getState();
    store.loadCourses(courses);

    store.toggleLock('A', 'A2');
    expect(getState().locks).toEqual({ A: 'A2' });
    expect(signatures()).toEqual(['A2-B1']);

    store.toggleLock('A', 'A2');
    expect(getState().locks).toEqual({});
    expect(signatures()).toEqual(['A1-B1', 'A2-B1']);
  });

  it('removes a course from its schedules and clears its pin', () => {
    const store = getState();
    store.loadCourses(courses);
    store.toggleLock('A', 'A2');
    store.toggleLock('B', 'B1');

    store.removeCourse('A');

    expect(getState().courses).toEqual([courses[1]]);
    expect(getState().selectedCourseIds).toEqual(new Set(['B']));
    expect(getState().locks).toEqual({ B: 'B1' });
    expect(signatures()).toEqual(['B1']);
  });

  it('toggles equivalent favorites by signature and removes a specific favorite', () => {
    const store = getState();
    store.loadCourses(courses);
    const [first, second] = getState().result!.schedules;
    const equivalent = { ...first, entries: [...first.entries].reverse(), score: first.score - 1 };

    store.toggleFavorite(first);
    store.toggleFavorite(second);
    expect(getState().favorites).toEqual([second, first]);

    store.toggleFavorite(equivalent);
    expect(getState().favorites).toEqual([second]);

    store.toggleFavorite(first);
    store.removeFavorite(scheduleSignature(second));
    expect(getState().favorites).toEqual([first]);
  });

  it('clamps navigation to the available schedule indices', () => {
    const store = getState();
    store.setIndex(5);
    store.goNext();
    expect(getState().currentIndex).toBe(0);

    store.loadCourses(courses);
    store.setIndex(100);
    expect(getState().currentIndex).toBe(1);
    store.goNext();
    expect(getState().currentIndex).toBe(1);
    store.goPrev();
    expect(getState().currentIndex).toBe(0);
    store.goPrev();
    expect(getState().currentIndex).toBe(0);
    store.goNext();
    expect(getState().currentIndex).toBe(1);
    store.setIndex(-5);
    expect(getState().currentIndex).toBe(0);
  });

  it('persists the inputs and favorites with the selection serialized as an array', () => {
    const store = getState();
    const filters = { ...defaultFilters, delivery: 'online' } as const;
    store.loadCourses(courses);
    store.toggleCourse('B');
    store.setFilters(filters);
    store.toggleLock('A', 'A2');
    const favorite = getState().result!.schedules[0];
    store.toggleFavorite(favorite);

    const raw = localStorage.getItem('demure-course-selection');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).state).toEqual({
      courses: JSON.parse(JSON.stringify(courses)),
      selectedCourseIds: ['A'],
      filters,
      locks: { A: 'A2' },
      favorites: JSON.parse(JSON.stringify([favorite])),
    });
  });

  it('re-ranks when adding sections to a new or existing course', () => {
    const store = getState();
    store.addSection({ code: 'CS 101', name: 'Intro' }, section('s1', 'Monday', 'Online'));
    expect(getState().selectedCourseIds).toEqual(new Set(['CS101']));
    expect(signatures()).toEqual(['s1']);

    store.addSection({ code: 'cs101', name: 'Intro' }, section('s2', 'Tuesday', 'Online'));
    expect(getState().courses).toHaveLength(1);
    expect(signatures()).toEqual(['s1', 's2']);
  });
});
