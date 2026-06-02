import { create } from 'zustand';
import type { Course } from '../domain/types';
import { generateSchedules } from '../scheduling/generator';
import { defaultFilters, type ScheduleFilters } from '../scheduling/filters';
import type { GenerateResult } from '../scheduling/types';

interface ScheduleState {
  courses: Course[];
  selectedCourseIds: Set<string>;
  filters: ScheduleFilters;
  result: GenerateResult | null;
  currentIndex: number;

  // Replace the loaded dataset; everything downstream (selection, result) resets.
  loadCourses: (courses: Course[]) => void;
  clearCourses: () => void;
  toggleCourse: (id: string) => void;
  setFilters: (filters: ScheduleFilters) => void;
  setFiltersEnabled: (enabled: boolean) => void;
  generate: () => GenerateResult;
  clearResult: () => void;
  goNext: () => void;
  goPrev: () => void;
}

export const useScheduleStore = create<ScheduleState>((set, get) => ({
  courses: [],
  selectedCourseIds: new Set(),
  filters: defaultFilters,
  result: null,
  currentIndex: 0,

  loadCourses: (courses) =>
    set({
      courses,
      selectedCourseIds: new Set(courses.map((c) => c.id)),
      result: null,
      currentIndex: 0,
    }),

  clearCourses: () =>
    set({ courses: [], selectedCourseIds: new Set(), result: null, currentIndex: 0 }),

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

  generate: () => {
    const { courses, selectedCourseIds, filters } = get();
    const result = generateSchedules(courses, selectedCourseIds, filters);
    set({ result, currentIndex: 0 });
    return result;
  },

  clearResult: () => set({ result: null, currentIndex: 0 }),

  goNext: () =>
    set((state) => {
      const total = state.result?.schedules.length ?? 0;
      return { currentIndex: Math.min(state.currentIndex + 1, Math.max(total - 1, 0)) };
    }),

  goPrev: () => set((state) => ({ currentIndex: Math.max(state.currentIndex - 1, 0) })),
}));
