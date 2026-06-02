import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import SavedView from './SavedView';
import { useScheduleStore } from '../../store/scheduleStore';
import type { ScoredSchedule } from '../../scheduling/types';

const favorite: ScoredSchedule = {
  courseCount: 1,
  score: 1000,
  breakdown: { coverage: 1, gaps: 1, daysOff: 0.8, timeOfDay: 1, delivery: 1 },
  entries: [
    {
      course: { id: 'CS101', code: 'CS 101', name: 'Intro to CS' },
      section: {
        id: 'A01',
        label: 'A01',
        registrationCode: '30001',
        meetings: [{ day: 'Monday', start: '09:00', end: '10:00', delivery: 'In-person' }],
      },
    },
  ],
};

const renderView = () =>
  render(
    <MantineProvider>
      <SavedView />
    </MantineProvider>,
  );

describe('SavedView', () => {
  beforeEach(() => {
    localStorage.clear();
    useScheduleStore.setState({ favorites: [] });
  });

  it('shows an empty state with no saved schedules', () => {
    renderView();
    expect(screen.getByText('No saved schedules')).toBeInTheDocument();
  });

  it('lists saved schedules and removes one', async () => {
    const user = userEvent.setup();
    useScheduleStore.setState({ favorites: [favorite] });
    renderView();

    expect(screen.getByText('CS 101')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Remove/ }));
    expect(useScheduleStore.getState().favorites).toHaveLength(0);
  });
});
