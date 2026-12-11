import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Course, Section } from '../domain/types';
import { generateSchedules } from '../scheduling/engine';
import { defaultFilters, type ScheduleFilters } from '../scheduling/filters';
import { scoreSchedule } from '../scheduling/scoring';
import { scheduleSignature, type GenerateResult, type ScoredSchedule } from '../scheduling/types';

interface ScheduleState {
  courses: Course[];
  selectedCourseIds: Set<string>;
  filters: ScheduleFilters;
  // Pinned section per course (courseId -> sectionId). A pinned course always uses it.
  locks: Record<string, string>;
  // Schedules the user has saved for later, newest first.
  favorites: ScoredSchedule[];
  // The ranking for the current courses, selection, filters and pins. Never stale: every
  // action that changes one of those recomputes it. Null when nothing is selected.
  result: GenerateResult | null;
  // How long the last search took, in milliseconds.
  searchMs: number;
  currentIndex: number;

  // Replace the loaded dataset. Selects every course and clears the pins.
  loadCourses: (courses: Course[]) => void;
  // Merge a manually built section into the dataset, creating the course if needed.
  addSection: (course: { code: string; name: string }, section: Section) => void;
  removeCourse: (id: string) => void;
  clearCourses: () => void;
  toggleCourse: (id: string) => void;
  setSelectedCourses: (ids: string[]) => void;
  setFilters: (filters: ScheduleFilters) => void;
  resetFilters: () => void;
  // Pin or unpin a section for a course.
  toggleLock: (courseId: string, sectionId: string) => void;
  clearLocks: () => void;
  // Save or unsave a schedule (deduped by signature).
  toggleFavorite: (schedule: ScoredSchedule) => void;
  removeFavorite: (signature: string) => void;
  setIndex: (index: number) => void;
  goNext: () => void;
  goPrev: () => void;
}

type Inputs = Pick<ScheduleState, 'courses' | 'selectedCourseIds' | 'filters' | 'locks'>;

// What gets written to localStorage. The ranking is derived and takes milliseconds to
// recompute, so it is left out; the entered dataset, the selection, and the preferences
// are what the user does not want to retype after a refresh.
interface PersistedState {
  courses: Course[];
  selectedCourseIds: string[];
  filters: ScheduleFilters;
  locks: Record<string, string>;
  favorites: ScoredSchedule[];
}

const now = () => (typeof performance === 'undefined' ? Date.now() : performance.now());

// Run the engine for a set of inputs. Normally the view goes back to the new best schedule.
// When `previous` is given, it stays on the schedule that was showing if that one survived:
// pinning a section of the timetable you are looking at should not throw you back to #1.
function rank(inputs: Inputs, previous?: ScheduleState) {
  if (inputs.selectedCourseIds.size === 0) {
    return { result: null, searchMs: 0, currentIndex: 0 };
  }
  const startedAt = now();
  const result = generateSchedules(inputs.courses, inputs.selectedCourseIds, inputs.filters, {
    locks: inputs.locks,
  });
  const searchMs = now() - startedAt;

  let currentIndex = 0;
  const viewing = previous?.result?.schedules[previous.currentIndex];
  if (viewing) {
    const signature = scheduleSignature(viewing);
    const found = result.schedules.findIndex((s) => scheduleSignature(s) === signature);
    if (found >= 0) currentIndex = found;
  }
  return { result, searchMs, currentIndex };
}

// Drop pins that point at a course or section that no longer exists.
function pruneLocks(locks: Record<string, string>, courses: Course[]): Record<string, string> {
  const next: Record<string, string> = {};
  for (const course of courses) {
    const sectionId = locks[course.id];
    if (sectionId && course.sections.some((s) => s.id === sectionId)) next[course.id] = sectionId;
  }
  return next;
}

// Preferences saved by version 1 had a master switch, a "hybrid" delivery option, and
// differently named spacing and days-off fields.
function migrateFilters(saved: Record<string, unknown> | undefined): ScheduleFilters {
  if (!saved) return defaultFilters;
  if (!('isEnabled' in saved)) return { ...defaultFilters, ...(saved as Partial<ScheduleFilters>) };
  if (!saved.isEnabled) return defaultFilters;

  const old = saved as Record<string, never>;
  return {
    ...defaultFilters,
    timeOfDay: old.timeOfDay ?? 'any',
    delivery: old.delivery === 'online' || old.delivery === 'inPerson' ? old.delivery : 'any',
    spacing: old.compactness === 'spread' ? 'breaks' : 'compact',
    minDaysOff: old.daysOff === 'twoDays' ? 2 : old.daysOff === 'oneDay' ? 1 : 0,
    earliestStart: old.earliestStart ?? null,
    latestEnd: old.latestEnd ?? null,
    maxGapHours: old.maxGapHours ?? null,
    requiredFreeDays: old.requiredFreeDays ?? [],
    avoidInstructors: old.avoidInstructors ?? [],
  };
}

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set) => {
      // Apply a change to the inputs and re-rank in the same update.
      const update = (change: (state: ScheduleState) => Partial<Inputs>, keepPosition = false) =>
        set((state) => {
          const changed = change(state);
          return {
            ...changed,
            ...rank({ ...state, ...changed }, keepPosition ? state : undefined),
          };
        });

      return {
        courses: [],
        selectedCourseIds: new Set(),
        filters: defaultFilters,
        locks: {},
        favorites: [],
        result: null,
        searchMs: 0,
        currentIndex: 0,

        loadCourses: (courses) =>
          update(() => ({
            courses,
            selectedCourseIds: new Set(courses.map((c) => c.id)),
            locks: {},
          })),

        addSection: (courseInput, section) =>
          update((state) => {
            const courseId = courseInput.code.replace(/\s+/g, '').toUpperCase();
            const courses = state.courses.map((c) => ({ ...c, sections: [...c.sections] }));
            let course = courses.find((c) => c.id === courseId);
            if (!course) {
              course = {
                id: courseId,
                code: courseInput.code,
                name: courseInput.name,
                sections: [],
              };
              courses.push(course);
            }
            course.sections.push(section);

            const selectedCourseIds = new Set(state.selectedCourseIds);
            selectedCourseIds.add(courseId);
            return { courses, selectedCourseIds };
          }),

        removeCourse: (id) =>
          update((state) => {
            const courses = state.courses.filter((c) => c.id !== id);
            const selectedCourseIds = new Set(state.selectedCourseIds);
            selectedCourseIds.delete(id);
            return { courses, selectedCourseIds, locks: pruneLocks(state.locks, courses) };
          }),

        clearCourses: () =>
          update(() => ({ courses: [], selectedCourseIds: new Set(), locks: {} })),

        toggleCourse: (id) =>
          update((state) => {
            const selectedCourseIds = new Set(state.selectedCourseIds);
            if (selectedCourseIds.has(id)) selectedCourseIds.delete(id);
            else selectedCourseIds.add(id);
            return { selectedCourseIds };
          }),

        setSelectedCourses: (ids) => update(() => ({ selectedCourseIds: new Set(ids) })),

        setFilters: (filters) => update(() => ({ filters })),

        resetFilters: () => update(() => ({ filters: defaultFilters })),

        toggleLock: (courseId, sectionId) =>
          update((state) => {
            const locks = { ...state.locks };
            if (locks[courseId] === sectionId) delete locks[courseId];
            else locks[courseId] = sectionId;
            return { locks };
          }, true),

        clearLocks: () => update(() => ({ locks: {} }), true),

        toggleFavorite: (schedule) =>
          set((state) => {
            const signature = scheduleSignature(schedule);
            const existing = state.favorites.filter((f) => scheduleSignature(f) !== signature);
            // If it was already saved, the filter above removed it (toggle off).
            if (existing.length !== state.favorites.length) return { favorites: existing };
            return { favorites: [schedule, ...state.favorites] };
          }),

        removeFavorite: (signature) =>
          set((state) => ({
            favorites: state.favorites.filter((f) => scheduleSignature(f) !== signature),
          })),

        setIndex: (index) =>
          set((state) => {
            const total = state.result?.schedules.length ?? 0;
            if (total === 0) return { currentIndex: 0 };
            return { currentIndex: Math.max(0, Math.min(index, total - 1)) };
          }),

        goNext: () =>
          set((state) => {
            const total = state.result?.schedules.length ?? 0;
            return { currentIndex: Math.min(state.currentIndex + 1, Math.max(total - 1, 0)) };
          }),

        goPrev: () => set((state) => ({ currentIndex: Math.max(state.currentIndex - 1, 0) })),
      };
    },
    {
      name: 'demure-course-selection',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // Sets do not survive JSON, so the selection is stored as an array.
      partialize: (state): PersistedState => ({
        courses: state.courses,
        selectedCourseIds: [...state.selectedCourseIds],
        filters: state.filters,
        locks: state.locks,
        favorites: state.favorites,
      }),
      // Old saved data is reshaped in merge below, which sees every version.
      migrate: (persisted) => persisted as PersistedState,
      merge: (persisted, current) => {
        const saved = persisted as Partial<PersistedState> | undefined;
        const courses = saved?.courses ?? [];
        const inputs: Inputs = {
          courses,
          selectedCourseIds: new Set(saved?.selectedCourseIds ?? []),
          filters: migrateFilters(saved?.filters as Record<string, unknown> | undefined),
          locks: pruneLocks(saved?.locks ?? {}, courses),
        };
        return {
          ...current,
          ...inputs,
          // Rescore saved schedules so ones saved under the old scoring show the new breakdown.
          favorites: (saved?.favorites ?? []).map((favorite) => ({
            ...favorite,
            ...scoreSchedule(favorite.entries, defaultFilters),
          })),
          ...rank(inputs),
        };
      },
    },
  ),
);
