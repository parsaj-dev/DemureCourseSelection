import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Course, Section } from '../domain/types';
import { generateSchedules } from '../scheduling/engine';
import { defaultFilters, type ScheduleFilters } from '../scheduling/filters';
import { scheduleSignature, type GenerateResult, type ScoredSchedule } from '../scheduling/types';

interface ScheduleState {
  courses: Course[];
  selectedCourseIds: Set<string>;
  filters: ScheduleFilters;
  // Pinned section per course (courseId -> sectionId). Locked courses always use that section.
  locks: Record<string, string>;
  // Schedules the user has saved for later, newest first.
  favorites: ScoredSchedule[];
  result: GenerateResult | null;
  currentIndex: number;

  // Replace the loaded dataset; everything downstream (selection, result) resets.
  loadCourses: (courses: Course[]) => void;
  // Merge a manually built section into the dataset, creating the course if needed.
  addSection: (course: { code: string; name: string }, section: Section) => void;
  clearCourses: () => void;
  toggleCourse: (id: string) => void;
  setFilters: (filters: ScheduleFilters) => void;
  setFiltersEnabled: (enabled: boolean) => void;
  // Pin or unpin a section for a course. Re-ranks immediately if a result is showing.
  toggleLock: (courseId: string, sectionId: string) => void;
  // Save or unsave a schedule (deduped by signature).
  toggleFavorite: (schedule: ScoredSchedule) => void;
  removeFavorite: (signature: string) => void;
  generate: () => GenerateResult;
  clearResult: () => void;
  setIndex: (index: number) => void;
  goNext: () => void;
  goPrev: () => void;
}

// What gets written to localStorage. The generated result and the current index are derived
// and cheap to recompute, so they are left out; the entered dataset, the selection, and the
// preferences are what the user does not want to retype after a refresh.
interface PersistedState {
  courses: Course[];
  selectedCourseIds: string[];
  filters: ScheduleFilters;
  locks: Record<string, string>;
  favorites: ScoredSchedule[];
}

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set, get) => ({
      courses: [],
      selectedCourseIds: new Set(),
      filters: defaultFilters,
      locks: {},
      favorites: [],
      result: null,
      currentIndex: 0,

      loadCourses: (courses) =>
        set({
          courses,
          selectedCourseIds: new Set(courses.map((c) => c.id)),
          locks: {},
          result: null,
          currentIndex: 0,
        }),

      addSection: (courseInput, section) =>
        set((state) => {
          const courseId = courseInput.code.replace(/\s+/g, '').toUpperCase();
          const courses = state.courses.map((c) => ({ ...c, sections: [...c.sections] }));
          let course = courses.find((c) => c.id === courseId);
          if (!course) {
            course = { id: courseId, code: courseInput.code, name: courseInput.name, sections: [] };
            courses.push(course);
          }
          course.sections.push(section);

          const selectedCourseIds = new Set(state.selectedCourseIds);
          selectedCourseIds.add(courseId);
          return { courses, selectedCourseIds, result: null, currentIndex: 0 };
        }),

      clearCourses: () =>
        set({
          courses: [],
          selectedCourseIds: new Set(),
          locks: {},
          result: null,
          currentIndex: 0,
        }),

      toggleCourse: (id) =>
        set((state) => {
          const next = new Set(state.selectedCourseIds);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return { selectedCourseIds: next, result: null, currentIndex: 0 };
        }),

      setFilters: (filters) => set({ filters, result: null, currentIndex: 0 }),

      setFiltersEnabled: (enabled) =>
        set((state) => ({ filters: { ...state.filters, isEnabled: enabled }, result: null })),

      toggleLock: (courseId, sectionId) => {
        const state = get();
        const locks = { ...state.locks };
        if (locks[courseId] === sectionId) delete locks[courseId];
        else locks[courseId] = sectionId;
        set({ locks });
        // Re-rank straight away so the change is visible without a manual regenerate.
        if (state.result) {
          const result = generateSchedules(state.courses, state.selectedCourseIds, state.filters, {
            locks,
          });
          set({ result, currentIndex: 0 });
        }
      },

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

      generate: () => {
        const { courses, selectedCourseIds, filters, locks } = get();
        const result = generateSchedules(courses, selectedCourseIds, filters, { locks });
        set({ result, currentIndex: 0 });
        return result;
      },

      clearResult: () => set({ result: null, currentIndex: 0 }),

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
    }),
    {
      name: 'demure-course-selection',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Sets do not survive JSON, so the selection is stored as an array.
      partialize: (state): PersistedState => ({
        courses: state.courses,
        selectedCourseIds: [...state.selectedCourseIds],
        filters: state.filters,
        locks: state.locks,
        favorites: state.favorites,
      }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<PersistedState> | undefined;
        return {
          ...current,
          ...saved,
          // Fill in any filter fields added since the data was saved.
          filters: { ...defaultFilters, ...saved?.filters },
          locks: saved?.locks ?? {},
          favorites: saved?.favorites ?? [],
          selectedCourseIds: new Set(saved?.selectedCourseIds ?? []),
        };
      },
    },
  ),
);
