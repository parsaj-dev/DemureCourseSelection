import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import ManualEntry from './ManualEntry';
import { useScheduleStore } from '../../store/scheduleStore';

const renderForm = () =>
  render(
    <MantineProvider>
      <ManualEntry />
    </MantineProvider>,
  );

describe('ManualEntry', () => {
  beforeEach(() => {
    localStorage.clear();
    useScheduleStore.setState({ courses: [], selectedCourseIds: new Set(), result: null });
  });

  it('builds a course and section from the form', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Course name'), 'Intro to Programming');
    await user.type(screen.getByLabelText('Course code'), 'CS 101');
    await user.type(screen.getByLabelText('Section'), 'A01');

    // The default meeting (Monday 09:00 to 10:00, In-person) is fine; just add it.
    await user.click(screen.getByRole('button', { name: /Add meeting/ }));
    await user.click(screen.getByRole('button', { name: /Add section/ }));

    const state = useScheduleStore.getState();
    expect(state.courses).toHaveLength(1);
    expect(state.courses[0].code).toBe('CS 101');
    expect(state.courses[0].sections[0].meetings).toHaveLength(1);
  });

  it('refuses to add a section with no meetings', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Course name'), 'Intro');
    await user.type(screen.getByLabelText('Course code'), 'CS 101');
    await user.type(screen.getByLabelText('Section'), 'A01');
    await user.click(screen.getByRole('button', { name: /Add section/ }));

    expect(screen.getByText(/Add at least one meeting/)).toBeInTheDocument();
    expect(useScheduleStore.getState().courses).toHaveLength(0);
  });
});
