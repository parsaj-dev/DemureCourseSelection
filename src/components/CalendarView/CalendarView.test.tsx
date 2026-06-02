import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import CalendarView from './CalendarView';
import { useScheduleStore } from '../../store/scheduleStore';
import type { GenerateResult } from '../../scheduling/types';

const renderView = () =>
  render(
    <MantineProvider>
      <CalendarView />
    </MantineProvider>,
  );

const result: GenerateResult = {
  schedules: [
    {
      courseCount: 1,
      entries: [
        {
          course: { id: 'A', code: 'CPRG 305', name: 'Software Testing' },
          section: {
            id: '30922',
            registrationCode: '30922',
            meetings: [{ day: 'Monday', start: '13:00', end: '14:50', delivery: 'In-person' }],
          },
        },
      ],
    },
  ],
  stats: { total: 1, courseIds: ['A'] },
};

describe('CalendarView', () => {
  beforeEach(() => {
    useScheduleStore.setState({ result: null, currentIndex: 0 });
  });

  it('prompts for data when no schedule has been generated', () => {
    renderView();
    expect(screen.getByText('No Schedule Selected')).toBeInTheDocument();
  });

  it('renders the generated schedule with its combination counter', () => {
    useScheduleStore.setState({ result, currentIndex: 0 });
    renderView();
    expect(screen.getByText(/Showing combination 1 of 1/)).toBeInTheDocument();
    expect(screen.getByText(/1 courses selected/)).toBeInTheDocument();
  });
});
