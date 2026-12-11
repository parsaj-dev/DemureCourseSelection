import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultFilters } from '../scheduling/filters';
import { useScheduleStore } from '../store/scheduleStore';
import App from './App';

const reset = () => {
  localStorage.clear();
  window.location.hash = '';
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
};

describe('App', () => {
  beforeEach(reset);

  it('lands on the pitch with a live sample timetable when there is no data', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /every timetable that fits/i,
    );
    expect(
      screen.getByRole('img', { name: /top-ranked timetable for the sample term/i }),
    ).toBeInTheDocument();
  });

  it('opens in the light theme even when the system prefers dark, and remembers a pick', async () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...original(query),
      matches: query.includes('prefers-color-scheme: dark'),
    })) as typeof window.matchMedia;
    try {
      const user = userEvent.setup();
      const first = render(<App />);
      expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'light');

      await user.click(screen.getByRole('button', { name: 'Toggle color scheme' }));
      expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark');

      // A fresh mount stands in for a reload: the stored choice wins over the default.
      first.unmount();
      render(<App />);
      expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark');
    } finally {
      window.matchMedia = original;
    }
  });

  it('ranks the sample term as soon as it is loaded, with no generate step', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /try the sample term/i }));

    expect(screen.getByText('6 of 6 picked')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Why it ranks #1' })).toBeInTheDocument();
    expect(screen.getByText(/possible combinations/)).toBeInTheDocument();
  });

  it('re-ranks when a course is unticked and explains an empty selection', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /try the sample term/i }));

    await user.click(screen.getByRole('checkbox', { name: /CPRG 216/ }));
    expect(screen.getByText('5 of 6 picked')).toBeInTheDocument();
    expect(useScheduleStore.getState().result?.requested).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: 'Pick all' }));
    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.getByRole('heading', { name: /pick at least one course/i })).toBeInTheDocument();
  });

  it('says which course a limit rules out', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /try the sample term/i }));

    // No sample section starts this late, so the limit removes every course.
    const state = useScheduleStore.getState();
    state.setFilters({ ...state.filters, earliestStart: '23:00' });

    const status = await screen.findByRole('status');
    expect(within(status).getByText(/every course you picked is ruled out/i)).toBeInTheDocument();
    expect(within(status).getAllByText(/before 11:00 PM/).length).toBeGreaterThan(0);
  });

  it('pins a section from the section list', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /try the sample term/i }));

    const first = useScheduleStore.getState().result!.schedules[0].entries[0];
    await user.click(screen.getByRole('button', { name: new RegExp(`^Pin ${first.course.code}`) }));

    const { locks, result } = useScheduleStore.getState();
    expect(locks[first.course.id]).toBe(first.section.id);
    for (const schedule of result!.schedules) {
      expect(schedule.entries.find((e) => e.course.id === first.course.id)?.section.id).toBe(
        first.section.id,
      );
    }
  });
});
